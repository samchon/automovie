import type {
  AutoMovieQuaternionTuple,
  IAutoMovieHelperSlide,
  IAutoMovieJointMotion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanSkeletonMathMultiply } from "../kinematics/skeleton-math/humanSkeletonMathMultiply";
import { humanSkeletonMathRotate } from "../kinematics/skeleton-math/humanSkeletonMathRotate";
import type { IHumanJawRig } from "./IHumanJawRig";

/**
 * Slide the base of the tongue by what each jaw motion leaves after its turn.
 *
 * The jaw's joint turns and does not slide. The lower teeth take the rest of the
 * motion as a shift of their rest place. A helper of the tongue would turn such a
 * shift with itself, so a raised tongue would climb as the jaw slides forward.
 * The base carries the shift under every turn of the tongue, and the floor and
 * the palate read the tongue where it is.
 *
 * @param jaws The jaw motions at weight 1.
 * @param jaw Rest world turn of the jaw bone.
 * @returns The motion of each channel that slides, and the range that every sum of
 *   them at weights up to 1 stays in.
 */
export function deriveHumanTongueSlides(
  jaws: readonly IHumanJawRig.IMotion[],
  jaw: AutoMovieQuaternionTuple,
): { motions: Map<string, IAutoMovieJointMotion>; range: IAutoMovieHelperSlide } {
  const min: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const max: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const motions: Map<string, IAutoMovieJointMotion> = new Map();
  for (const { channel, rotation, residual } of jaws) {
    if (Math.hypot(...residual) <= SIGNIFICANT_SHIFT) continue;
    const [x, y, z, w]: AutoMovieQuaternionTuple = humanSkeletonMathMultiply(
      rotation,
      jaw,
    );
    const shift = humanSkeletonMathRotate([-x, -y, -z, w], residual);
    const translation: IAutoMovieVector3 = {
      x: shift[0],
      y: shift[1],
      z: shift[2],
    };
    for (const axis of ["x", "y", "z"] as const) {
      min[axis] += Math.min(0, translation[axis]);
      max[axis] += Math.max(0, translation[axis]);
    }
    motions.set(channel, {
      joint: "tongueBase",
      flexion: 0,
      abduction: 0,
      twist: 0,
      translation,
    });
  }
  return { motions, range: { min, max } };
}

/**
 * MPFB2 drops shifts below `SIGNIFICANT_SHIFT_MINIMUM`, 0.0001 HM08 units,
 * 1e-5 m (mpfb2 d9648f3, `src/mpfb/services/faceservice.py`).
 */
const SIGNIFICANT_SHIFT: number = 1e-5;
