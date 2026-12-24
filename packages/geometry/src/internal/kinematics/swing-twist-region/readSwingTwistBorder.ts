import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
} from "@automovie/interface";

import { SWING_TWIST_RAYS } from "../swing-twist/SWING_TWIST_RAYS";
import { sameSwingTwistBasis } from "../swing-twist/sameSwingTwistBasis";
import { swingTwistBasisOf } from "../swing-twist/swingTwistBasisOf";

/**
 * Read the measured border of a limit on each ray, no farther than its `reach`.
 *
 * @returns `null` where the limit states none, or states it in axes that are not the joint's.
 */
export function readSwingTwistBorder(
  { swingTwist }: IAutoMovieJointConstraint,
  { axes, swing }: IAutoMovieJointRotationFrame,
): Float64Array | null {
  const border: readonly number[] | undefined = swingTwist?.border;
  if (border === undefined || border.length === 0) return null;
  if (
    swingTwist?.axes !== undefined &&
    swingTwist.axes !== axes &&
    !sameSwingTwistBasis(swingTwistBasisOf(swingTwist.axes), swing ?? swingTwistBasisOf(axes))
  )
    return null;
  const cap: number = swingTwist?.reach ?? 180;
  return Float64Array.from({ length: SWING_TWIST_RAYS }, (_, ray: number): number => {
    const place: number = (ray * border.length) / SWING_TWIST_RAYS;
    const before: number = Math.floor(place);
    const start: number = border[before]!;
    const end: number = border[(before + 1) % border.length]!;
    return Math.min(cap, start + (end - start) * (place - before));
  });
}