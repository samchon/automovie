import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { readHumanDigitBones } from "../../posture/internal/readHumanDigitBones";
import { HUMAN_ARM_PLAYED_FINGERS } from "./HUMAN_ARM_PLAYED_FINGERS";

/*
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
): (seconds: number) => IAutoMovieMotionHumanPosture["joints"] {
  const n: number = times.length;
  return (seconds: number): IAutoMovieMotionHumanPosture["joints"] => {
    if (n === 0) return {};
    if (seconds <= times[0]!) return { ...states[0]! };
    if (seconds >= times[n - 1]!) return { ...states[n - 1]! };

    // The interval holding the second, by bisection.
    let lo: number = 0;
    let hi: number = n - 1;
    while (hi - lo > 1) {
      const mid: number = (lo + hi) >> 1;
      if (times[mid]! <= seconds) lo = mid;
      else hi = mid;
    }
    const s: number = (seconds - times[lo]!) / (times[hi]! - times[lo]!);
    const a: IAutoMovieMotionHumanPosture["joints"] = states[lo]!;
    const b: IAutoMovieMotionHumanPosture["joints"] = states[hi]!;
    const out: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const bone of DIGIT_BONES) {
      const from: readonly [number, number, number] | undefined = a[bone] ?? b[bone];
      if (from === undefined) continue;
      const to: readonly [number, number, number] = b[bone] ?? from;
      out[bone] = [
        from[0] + (to[0] - from[0]) * s,
        from[1] + (to[1] - from[1]) * s,
        from[2] + (to[2] - from[2]) * s,
      ];
    }
    return out;
  };
}

/*
 * The two hands.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/*
 * Both hands' digit bones, each finger's chain in order.
 */
const DIGIT_BONES: readonly AutoMovieHumanoidBone[] = SIDES.flatMap(
  (side: AutoMovieHumanSide): AutoMovieHumanoidBone[] =>
    HUMAN_ARM_PLAYED_FINGERS.flatMap((name: string): AutoMovieHumanoidBone[] =>
      readHumanDigitBones(side, name),
    ),
);
