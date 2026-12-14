import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { readHumanDigitBones } from "../hand-kinematics/readHumanDigitBones";
import { SIDES } from "../reference-frames/SIDES";
import { HUMAN_ARM_PLAYED_FINGERS } from "./HUMAN_ARM_PLAYED_FINGERS";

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
  if (states.every((state): boolean => state === first))
    return (): IAutoMovieMotionHumanPosture["joints"] => first;
  const last: IAutoMovieMotionHumanPosture["joints"] = states[n - 1]!;
  const segment: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      n,
      (k: number): number => times[k]!,
      "next",
    );
  const pieces: readonly (readonly IDigit[])[] = states
    .slice(0, -1)
    .map(
      (
        a: IAutoMovieMotionHumanPosture["joints"],
        k: number,
      ): readonly IDigit[] => {
        const b: IAutoMovieMotionHumanPosture["joints"] = states[k + 1]!;
        return DIGIT_BONES.flatMap((bone: AutoMovieHumanoidBone): IDigit[] => {
          const from: readonly [number, number, number] | undefined =
            a[bone] ?? b[bone];
          return from === undefined
            ? []
            : [{ bone, from, to: b[bone] ?? from }];
        });
      },
    );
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

/**
 * Both hands' digit bones, each finger's chain in order.
 */
const DIGIT_BONES: readonly AutoMovieHumanoidBone[] = SIDES.flatMap(
  (side: AutoMovieHumanSide): AutoMovieHumanoidBone[] =>
    HUMAN_ARM_PLAYED_FINGERS.flatMap((name: string): AutoMovieHumanoidBone[] =>
      readHumanDigitBones(side, name),
    ),
);
