import { AutoMovieGeometryExpressionChannelsOperations as Channels } from "@automovie/geometry";
import type {
  AutoMovieFacialControlChannel as Channel,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieMotionInterval,
  IAutoMovieMotionSample,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { ISpokenLine } from "../human-speech/ISpokenLine";
import type { IVoice } from "../human-speech/IVoice";
import { prepareVoice } from "../human-speech/prepareVoice";
import { motionFailure } from "../motion/motionFailure";
import type { IFaceSource } from "./IFaceSource";
import type { IFaceWriter } from "./IFaceWriter";
import type { IGazeShift } from "./IGazeShift";
import { prepareAccentedBrows } from "./prepareAccentedBrows";
import { prepareBlinks } from "./prepareBlinks";
import { prepareFaceWriter } from "./prepareFaceWriter";
import { prepareTension } from "./prepareTension";

/** The order the tiers are laid over each other. Speech lies beneath the last. */
const TIERS: readonly IFaceWriter["tier"][] = [
  "base",
  "beat",
  "micro",
  "override",
];

/** The channels that raise the brows, each with what draws the same brow down. */
const BROWS: readonly { readonly raised: Channel; readonly lowered: readonly Channel[] }[] = [
  { raised: "browInnerUp", lowered: ["browDownLeft", "browDownRight"] },
  { raised: "browOuterUpLeft", lowered: ["browDownLeft"] },
  { raised: "browOuterUpRight", lowered: ["browDownRight"] },
];

/**
 * Prepare one performer's face: a reader of the weight of every channel its
 * actions name, and of the mouth of its lines, at any film second.
 *
 * The tension of a carriage lies beneath everything. Each expression takes its
 * channels from what lies beneath it as far as it shows. A passing trace joins it
 * by the performer's policy instead. While a sound is spoken the lower face keeps
 * what the policy lets an expression carry, and lips that close or meet the teeth
 * are held apart by no expression. The accents of a line raise the brows beneath
 * the last tier, and the blinks of the living eyes close the lids over all of them.
 *
 * @param source The performer's expressions, living eyes and lines.
 * @param interval The film's interval.
 * @param shifts The performer's shifts of gaze, in time order.
 */
export function prepareFace(
  source: IFaceSource,
  interval: IAutoMovieMotionInterval,
  shifts: readonly IGazeShift[] = [],
): IAutoMovieResult<
  (second: number) => Omit<IAutoMovieMotionSample, "pose">,
  Registry.IRelative<string>,
  null
> {
  const { performer, mix } = source;
  const writers: IFaceWriter[] = [];
  for (const expression of source.expressions) {
    const writer: ReturnType<typeof prepareFaceWriter> = prepareFaceWriter(
      expression,
      interval,
    );
    if (!writer.success) return writer;
    if (writer.value) writers.push(writer.value);
  }
  writers.sort(
    (a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || a.start - b.start,
  );
  for (const [i, a] of writers.entries()) {
    for (const b of writers.slice(i + 1)) {
      const shared: Channel | undefined = a.channels.find((channel) =>
        b.channels.includes(channel),
      );
      if (shared === undefined) continue;
      if (a.tier === b.tier && a.start < b.stop && b.start < a.stop)
        return motionFailure("motion.face", "conflict", shared, "one expression per channel at one priority",
          `Actions ${a.action} and ${b.action} of ${performer} both write "${shared}" over the same seconds.`, b.path);
      if (
        !mix &&
        b.tier === "micro" &&
        a.tier !== "micro" &&
        a.start < b.end &&
        b.start < a.end
      )
        return motionFailure("motion.face", "parameter", shared, "a facial mix policy on the performer",
          `The trace of ${b.action} meets the expression of ${a.action} on "${shared}" of ${performer}.`,
          ["performers", performer, "face"]);
    }
    if (mix || a.tier === "override") continue;
    const channel: Channel | undefined = a.channels.find(voiced);
    const line: ISpokenLine | undefined = channel &&
      source.speech.find((
      { start, end },
    ) => a.start < end && start < a.end);
    if (line) return motionFailure("motion.face", "parameter", channel!, "a facial mix policy on the performer",
      `The line "${line.speech.line}" meets the expression of ${a.action} on "${channel}" of ${performer}.`,
      ["performers", performer, "face"]);
  }

  const accented: ((second: number) => number) | null = prepareAccentedBrows(
    source,
    interval,
  );
  const tense: ((second: number) => number) | null = prepareTension(
    source.tensions,
  );
  const named: ReadonlySet<Channel> = new Set([
    ...(tense ? prepareTension.CHANNELS : []),
    ...writers.flatMap((writer) => writer.channels),
    ...(source.eyes.length ? ["eyeBlinkLeft", "eyeBlinkRight"] as const : []),
    ...(accented ? BROWS.map(({ raised }) => raised) : []),
  ]);
  const channels: readonly Channel[] = (Object.keys(Channels.FACIAL_CHANNEL_LAYOUT) as Channel[])
    .filter((channel) => named.has(channel));
  const slots: readonly (readonly number[])[] =
    writers.map((writer) =>
      writer.channels.map((channel) => channels.indexOf(channel)),
    );
  const over: number = writers.filter(
    (writer) => writer.tier !== "override",
  ).length;
  const spoken: readonly {
    readonly slot: number;
    /** The visemes that let this channel hold no lip apart. */
    readonly closers: readonly ("PP" | "FF")[];
  }[] = channels.flatMap((channel, slot) =>
    voiced(channel)
      ? [
          {
            slot,
            closers: channel === "jawOpen" || channel.startsWith("mouthLowerDown")
              ? ["PP", "FF"]
              : channel.startsWith("mouthUpperUp")
                ? ["PP"]
                : [],
          },
        ]
      : [],
  );
  const brows: readonly { readonly slot: number; readonly held: readonly number[] }[] = BROWS.map((
    { raised, lowered },
  ) =>
    ({ slot: channels.indexOf(raised), held: lowered.map((channel) => channels.indexOf(channel)).filter((
      at,
    ) => at >= 0) }));
  const { speechMouthAuthority: authority, emotionCarryThrough: carried } =
    mix ?? { speechMouthAuthority: 1, emotionCarryThrough: 0 };

  function join(
    tier: IFaceWriter["tier"],
    beneath: number,
    presence: number,
    weight: number,
  ): number {
    if (tier === "micro" && mix?.blendMode === "additive")
      return 1 -
      (1 -
      beneath) * (1 -
      weight);
    if (tier === "micro" && mix?.blendMode === "max")
      return Math.max(beneath, weight);
    return beneath * (1 - presence) + weight;
  }
  function lay(
    from: number,
    to: number,
    weights: number[],
    second: number,
  ): number {
    let mouth: number = 0;
    for (let w: number = from; w < to; ++w) {
      const writer: IFaceWriter = writers[w]!;
      const sample: IFaceWriter.ISample | null = writer.at(second);
      if (!sample) continue;
      for (const [i, slot] of slots[w]!.entries())
        weights[slot] =
          Math.min(1, join(writer.tier, weights[slot]!, sample.presence, sample.weights[i]!));
      if (writer.channels.some(voiced))
        mouth = Math.max(mouth, sample.presence);
    }
    return mouth;
  }
  const resting: readonly number[] = tense
    ? prepareTension.CHANNELS.map((channel) => channels.indexOf(channel))
    : [];
  /** The face beneath every expression. */
  function rest(second: number): number[] {
    const weights: number[] = channels.map((): number => 0);
    if (tense) for (const slot of resting) weights[slot] = tense(second);
    return weights;
  }
  const lids: readonly { readonly closed: number; readonly wide: number }[] =
    (["Left", "Right"] as const).map((side) =>
      ({ closed: channels.indexOf(`eyeBlink${side}`), wide: channels.indexOf(`eyeWide${side}`) }));
  // The more closed lid decides: a person who winks does not blink the other eye.
  const blink: ReturnType<typeof prepareBlinks> = prepareBlinks(
    source,
    shifts,
    (second) => {
      const weights: number[] = rest(second);
      lay(0, writers.length, weights, second);
      return Math.max(...lids.map(({ closed }) => weights[closed]!));
    },
  );
  if (!blink.success) return blink;
  const voice: ((second: number) => IVoice) | null = source.speech.length
    ? prepareVoice(source.speech)
    : null;

  function read(second: number): Omit<IAutoMovieMotionSample, "pose"> {
    const weights: number[] = rest(second);
    lay(0, over, weights, second);
    // An accent raises the brows as far as the expression beneath leaves them free to.
    if (accented) for (const { slot, held } of brows)
      weights[slot] = weights[slot]! +
        accented(second) * (1 -
          weights[slot]!) * (1 -
          Math.max(0, ...held.map((
          at,
        ) => weights[at]!)));
    const { visemes, share, effort }: IVoice = voice?.(second) ??
      { visemes: new Map(), share: 0, effort: 1 };
    for (const { slot, closers } of spoken) {
      const closed: number = closers.reduce(
        (sum, viseme) => sum + (visemes.get(viseme) ?? 0),
        0,
      );
      weights[slot] =
        weights[slot]! * (1 -
        share * authority * (1 -
        carried)) * (1 -
        closed * authority);
    }
    // An expression that takes the mouth from every other tier takes it from speech.
    const taken: number = lay(over, writers.length, weights, second);
    // The lids close over the whole face. One held wide gives way to its closure.
    const falling: number = blink.value!(second);
    for (const { closed, wide } of lids) {
      if (closed < 0) continue;
      weights[closed] = 1 - (1 - weights[closed]!) * (1 - falling);
      if (wide >= 0) weights[wide] = weights[wide]! * (1 - weights[closed]!);
    }
    const mouth: IAutoMovieHumanVisemeWeights = {};
    let silence: number = 1;
    for (const [viseme, weight] of visemes) {
      const shown: number = weight * authority * (1 - taken);
      mouth[viseme] = shown;
      silence -= shown;
    }
    return {
      expression: {
        preset: "neutral",
        intensity: 0,
        blendshapes: channels.map((channel, i) => ({
          channel,
          weight: weights[i]!,
        })),
      },
      ...(voice && { visemes: { ...mouth, sil: Math.max(0, silence) }, voiceEffort: effort }),
    };
  }
  return { success: true, value: read };
}

/** Whether speech moves what a channel moves: the lips, the jaw or the tongue. */
function voiced(channel: Channel): boolean {
  const { region } = Channels.FACIAL_CHANNEL_LAYOUT[channel];
  return region === "jaw" ||
    region === "tongue" ||
    (region === "lowerFace" &&
    !channel.startsWith("neck"));
}
