import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanLayerSpeechCadence,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { ISpokenLine } from "../human-speech/ISpokenLine";
import { spokenAccents } from "../human-speech/spokenAccents";
import { spokenPhrases } from "../human-speech/spokenPhrases";
import type { IHumanLayer } from "./IHumanLayer";
import type { ILayerSpan } from "./ILayerSpan";
import type { ISpokenBreath } from "./ISpokenBreath";
import type { IStep } from "./IStep";
import { breathJoints } from "./breathJoints";
import { holdsWhole } from "./holdsWhole";
import { layerShare } from "./layerShare";
import { prepareSteps } from "./prepareSteps";

/** Seconds of a nod down to its accent and back. Authored: no study found gives both ways. */
const NOD = { to: 0.2, back: 0.3 } as const;

/** Seconds of the head's way to the end of a phrase and back. Authored. */
const CLOSE = { to: 0.4, back: 0.6 } as const;

/** The joints that share a nod evenly, as they share the drift of an idle head. */
const NECK: readonly Bone[] = ["neck", "head"];

/**
 * Prepare what a performer's lines add to the head and the trunk, null while
 * nothing is spoken inside the window.
 *
 * The lowest point of a nod meets the peak of its accented syllable, and nods
 * that follow closely add up on the way. A movement that the window does not
 * hold whole is left out.
 */
export function prepareSpeechCadence(
  { performer, span, lines, breaths, interval }: prepareSpeechCadence.IProps,
): IHumanLayer | null {
  const { layer: { headScale }, start, end } = span;
  const nods: IStep[] = [];
  /** Turn the head by some degrees at a second and take it back. */
  function turn(
    from: number,
    second: number,
    to: number,
    change: number,
  ): void {
    if (holdsWhole(span, interval, { start: from, end: to }))
      nods.push({ start: from, end: second, change }, { start: second, end: to, change: -change });
  }
  if (headScale !== undefined) {
    for (const { second, strength } of spokenAccents(lines))
      turn(second - NOD.to, second, second + NOD.back, headScale * strength);
    for (const phrase of spokenPhrases(lines)) if (
      phrase.ending === "falling" ||
      phrase.ending === "rising"
    )
      turn(Math.max(phrase.start, phrase.end - CLOSE.to), phrase.end, phrase.end + CLOSE.back,
        phrase.ending === "falling" ? headScale : -headScale);
  }
  nods.sort((a, b) => a.start - b.start);
  const air: readonly IStep[] = breaths.flatMap(({ steps }) => steps);
  if (!nods.length && !air.length) return null;

  const nod: (second: number) => number = prepareSteps(nods);
  const filled: (second: number) => number = prepareSteps(air);
  const turns: ReadonlySet<number> = new Set(
    [...nods, ...air].flatMap((step) => [step.start, step.end]),
  );
  return {
    performer,
    start,
    end,
    yields: false,
    keys: [
      start,
      ...[...turns].filter((at) => at > start && at < end).sort((a, b) => a - b),
      end,
    ],
    at: (second) => {
      const shown: number = layerShare(span, second);
      const flexion: number = shown * nod(second) / NECK.length;
      return {
        joints: [
          ...(nods.length ? NECK.map((bone) => ({ bone, flexion, abduction: 0, twist: 0 })) : []),
          ...(air.length ? breathJoints(shown * filled(second)) : []),
        ],
        pelvis: { x: 0, y: 0, z: 0 },
      };
    },
  };
}

export namespace prepareSpeechCadence {
  export interface IProps {
    readonly performer: string;
    readonly span: ILayerSpan & { readonly layer: Context.IData<IAutoMovieMotionHumanLayerSpeechCadence> };

    /** The performer's lines in time order. */
    readonly lines: readonly ISpokenLine[];

    /** The breaths this layer takes for them, in time order. */
    readonly breaths: readonly ISpokenBreath[];
    readonly interval: IAutoMovieMotionInterval;
  }
}
