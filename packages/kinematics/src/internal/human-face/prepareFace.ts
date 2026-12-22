import { AutoMovieGeometryExpressionChannelsOperations as Channels } from "@automovie/geometry";
import type {
  AutoMovieFacialControlChannel as Channel,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieExpression,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IFaceSource } from "./IFaceSource";
import type { IFaceWriter } from "./IFaceWriter";
import type { IGazeShift } from "./IGazeShift";
import { prepareBlinks } from "./prepareBlinks";
import { prepareFaceWriter } from "./prepareFaceWriter";

/** The order the tiers are laid over each other. */
const TIERS: readonly IFaceWriter["tier"][] = ["base", "beat", "micro", "override"];

/**
 * Prepare one performer's face: a reader of the weight of every channel its
 * actions name, at any film second.
 *
 * Each expression takes its channels from what lies beneath it as far as it
 * shows. A passing trace joins it by the performer's policy instead. The blinks
 * of the living eyes close the lids over all of them.
 *
 * @param source The performer's expressions and living eyes.
 * @param interval The film's interval.
 * @param shifts The performer's shifts of gaze, in time order.
 */
export function prepareFace(
  source: IFaceSource,
  interval: IAutoMovieMotionInterval,
  shifts: readonly IGazeShift[] = [],
): IAutoMovieResult<(second: number) => IAutoMovieExpression, Registry.IRelative<string>, null> {
  const { performer, mix } = source;
  const writers: IFaceWriter[] = [];
  for (const expression of source.expressions) {
    const writer: ReturnType<typeof prepareFaceWriter> = prepareFaceWriter(expression, interval);
    if (!writer.success) return writer;
    if (writer.value) writers.push(writer.value);
  }
  writers.sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || a.start - b.start);
  for (const [i, a] of writers.entries()) for (const b of writers.slice(i + 1)) {
    const shared: Channel | undefined = a.channels.find((channel) => b.channels.includes(channel));
    if (shared === undefined) continue;
    if (a.tier === b.tier && a.start < b.stop && b.start < a.stop)
      return motionFailure("motion.face", "conflict", shared, "one expression per channel at one priority",
        `Actions ${a.action} and ${b.action} of ${performer} both write "${shared}" over the same seconds.`, b.path);
    if (!mix && b.tier === "micro" && a.tier !== "micro" && a.start < b.end && b.start < a.end)
      return motionFailure("motion.face", "parameter", shared, "a facial mix policy on the performer",
        `The trace of ${b.action} meets the expression of ${a.action} on "${shared}" of ${performer}.`,
        ["performers", performer, "face"]);
  }

  const named: ReadonlySet<Channel> = new Set([
    ...writers.flatMap((writer) => writer.channels),
    ...(source.eyes.length ? ["eyeBlinkLeft", "eyeBlinkRight"] as const : []),
  ]);
  const channels: readonly Channel[] = (Object.keys(Channels.FACIAL_CHANNEL_LAYOUT) as Channel[])
    .filter((channel) => named.has(channel));
  const slots: readonly (readonly number[])[] =
    writers.map((writer) => writer.channels.map((channel) => channels.indexOf(channel)));

  function join(tier: IFaceWriter["tier"], beneath: number, presence: number, weight: number): number {
    if (tier === "micro" && mix?.blendMode === "additive") return 1 - (1 - beneath) * (1 - weight);
    if (tier === "micro" && mix?.blendMode === "max") return Math.max(beneath, weight);
    return beneath * (1 - presence) + weight;
  }
  function show(second: number): number[] {
    const weights: number[] = channels.map((): number => 0);
    for (const [w, writer] of writers.entries()) {
      const sample: IFaceWriter.ISample | null = writer.at(second);
      if (!sample) continue;
      for (const [i, slot] of slots[w]!.entries())
        weights[slot] = Math.min(1, join(writer.tier, weights[slot]!, sample.presence, sample.weights[i]!));
    }
    return weights;
  }

  const lids: readonly { readonly closed: number; readonly wide: number }[] =
    (["Left", "Right"] as const).map((side) =>
      ({ closed: channels.indexOf(`eyeBlink${side}`), wide: channels.indexOf(`eyeWide${side}`) }));
  // The more closed lid decides: a person who winks does not blink the other eye.
  const blink: ReturnType<typeof prepareBlinks> = prepareBlinks(source, shifts, (second) => {
    const weights: readonly number[] = show(second);
    return Math.max(...lids.map(({ closed }) => weights[closed]!));
  });
  if (!blink.success) return blink;
  function read(second: number): IAutoMovieExpression {
    const weights: number[] = show(second);
    // The lids close over the whole face. One held wide gives way to its closure.
    const falling: number = blink.value!(second);
    for (const { closed, wide } of lids) {
      if (closed < 0) continue;
      weights[closed] = 1 - (1 - weights[closed]!) * (1 - falling);
      if (wide >= 0) weights[wide] = weights[wide]! * (1 - weights[closed]!);
    }
    return {
      preset: "neutral",
      intensity: 0,
      blendshapes: channels.map((channel, i) => ({ channel, weight: weights[i]! })),
    };
  }
  return { success: true, value: read };
}
