import { AutoMovieCoreKeyframeSearch } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_ARM_PLAYED_BONES } from "./HUMAN_ARM_PLAYED_BONES";

/**
 * The finger state played over the plan's instants: linear in each joint
 * between neighbouring instants, held at the first before them and at the
 * last after them.
 * Parameter times: The instants, seconds, ascending.
 * Parameter states: The finger state at each instant.
 * Returns: The state at a second.
 */
export function prepareHumanArmPlayed(
  times: readonly number[],
  states: readonly IAutoMovieMotionHumanPosture["joints"][],
): (t: number) => IAutoMovieMotionHumanPosture["joints"] {
  const n: number = times.length;
  if (n === 0) return (): IAutoMovieMotionHumanPosture["joints"] => ({});
  const start: number = times[0]!;
  const end: number = times[n - 1]!;
  const first: IAutoMovieMotionHumanPosture["joints"] = states[0]!;
  if (
    states.every((state: IAutoMovieMotionHumanPosture["joints"]): boolean => state === first)
  )
    return (): IAutoMovieMotionHumanPosture["joints"] => first;
  const last: IAutoMovieMotionHumanPosture["joints"] = states[n - 1]!;
  const segment: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareSegment(
      n,
      (k: number): number => times[k]!,
      "next",
    );
  // An interior key ends one segment and starts the next. Retain its raw
  // value once. A missing key borrows the neighbour only on that segment.
  const pieces: IDigit[][] = [];
  const previous: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of HUMAN_ARM_PLAYED_BONES) previous[bone] = first[bone];
  for (let k: number = 1; k < n; ++k) {
    const piece: IDigit[] = [];
    const current: IAutoMovieMotionHumanPosture["joints"] = states[k]!;
    for (const bone of HUMAN_ARM_PLAYED_BONES) {
      const next: IDigit["to"] | undefined = current[bone];
      const from: IDigit["from"] | undefined = previous[bone] ?? next;
      if (from !== undefined) piece.push({ bone, from, to: next ?? from });
      previous[bone] = next;
    }
    pieces.push(piece);
  }
  return (t: number): IAutoMovieMotionHumanPosture["joints"] => {
    if (t <= start) return first;
    if (t >= end) return last;
    const k: number = segment(t);
    const u: number = (t - times[k]!) / (times[k + 1]! - times[k]!);
    const out: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, from, to } of pieces[k]!)
      out[bone] = [
        from[0] + (to[0] - from[0]) * u,
        from[1] + (to[1] - from[1]) * u,
        from[2] + (to[2] - from[2]) * u,
      ];
    return out;
  };
}

/**
 * One digit bone's angles at the two ends of a piece.
 */
interface IDigit {
  /**
   * The bone.
   */
  bone: AutoMovieHumanoidBone;

  /**
   * Its angles at the piece's start, degrees.
   */
  from: readonly [number, number, number];

  /**
   * Its angles at the piece's end, degrees.
   */
  to: readonly [number, number, number];
}
