import type { AutoMovieClinicalAxis, AutoMovieHumanoidBone } from "@automovie/interface";

import type { HumanCaptureLimb, HumanCaptureStance } from "./HumanCaptureStance";

/**
 * One joint turned step by step about one axis, with its other axes at zero.
 *
 * @returns The stances by `<bone>.<axis> <share>`.
 */
export function gradeHumanCaptureJoint(
  bone: AutoMovieHumanoidBone | HumanCaptureLimb,
  axis: AutoMovieClinicalAxis,
  shares: readonly number[],
): Record<string, HumanCaptureStance> {
  return Object.fromEntries(shares.map((share: number): [string, HumanCaptureStance] => {
    const turn = (one: AutoMovieClinicalAxis): number => one === axis ? share : 0;
    return [`${bone}.${axis} ${share}`, {
      [bone]: [turn("flexion"), turn("abduction"), turn("twist")],
    }];
  }));
}
