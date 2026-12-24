import { AutoMovieGeometrySolidQuaternion as Q } from "@automovie/geometry";
import type {
  AutoMovieQuaternionTuple,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanChannelMotion } from "./IHumanChannelMotion";
import type { IHumanHelper } from "./IHumanHelper";
import type { IHumanJawRig } from "./IHumanJawRig";
import { leastHumanShift } from "./leastHumanShift";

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
 * @param accuracy Greatest error of a point of the drawn skin that is allowed, metres.
 * @returns The motion of each channel that slides, and the range that every sum of
 *   them at weights up to 1 stays in.
 */
export function deriveHumanTongueSlides(
  jaws: readonly IHumanJawRig.IMotion[],
  jaw: AutoMovieQuaternionTuple,
  accuracy: number,
): { motions: Map<string, IHumanChannelMotion>; range: IHumanHelper.ISlide } {
  const leastShift: number = leastHumanShift(accuracy);
  const min: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const max: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const motions: Map<string, IHumanChannelMotion> = new Map();
  for (const { channel, rotation, residual } of jaws) {
    if (Math.hypot(...residual) <= leastShift) continue;
    const [x, y, z, w]: AutoMovieQuaternionTuple = Q.multiply(
      rotation,
      jaw,
    );
    const shift = Q.rotate([-x, -y, -z, w], residual);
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
      channel,
      joint: "tongueBase",
      flexion: 0,
      abduction: 0,
      twist: 0,
      translation,
    });
  }
  return { motions, range: { min, max } };
}
