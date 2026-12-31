import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanJointFollow } from "./IHumanJointFollow";

/**
 * Settle what goes along with a raised limb for a body that was measured with its limbs raised.
 *
 * Its rest holds the joint where that raise had brought it. So no turn begins below the raise at
 * rest, and the body stands as it was measured.
 *
 * @param placeOf Place of a joint while the body rests, metres. A follow is left out where one end
 *   of its limb is missing.
 */
export function settleHumanFollows(
  follows: readonly IHumanJointFollow[],
  placeOf: (bone: string) => IAutoMovieVector3 | undefined,
): IHumanJointFollow[] {
  return follows.flatMap((follow): IHumanJointFollow[] => {
    const [start, end] = [placeOf(follow.of), placeOf(follow.toward)];
    if (start === undefined || end === undefined) return [];
    const raise: number = (AutoMovieGeometryVector3.angleBetween(AutoMovieGeometryVector3.subtract(end, start), follow.from) * 180) / Math.PI;
    return [{ ...follow, after: Math.max(follow.after, raise) }];
  });
}
