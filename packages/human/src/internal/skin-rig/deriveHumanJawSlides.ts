import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidQuaternion,
} from "@automovie/geometry";
import type {
  AutoMovieQuaternionTuple,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanChannelMotion } from "./IHumanChannelMotion";
import type { IHumanHelper } from "./IHumanHelper";
import type { IHumanJawRig } from "./IHumanJawRig";
import { leastHumanShift } from "./leastHumanShift";

/**
 * Slide a link that hangs from the jaw by what each jaw motion leaves after its turn.
 *
 * The jaw's joint turns and does not slide. The lower teeth take the rest of the
 * motion as a shift of their rest place. A link further out would turn such a
 * shift with itself, so a raised tongue would climb as the jaw slides forward.
 * The first link of the chain carries the shift under every turn of the others, and
 * a floor and a ceiling read the chain where it is.
 *
 * @param jaws The jaw motions at weight 1.
 * @param jaw Rest world turn of the jaw bone.
 * @param joint The link.
 * @param accuracy Greatest error of a point of the drawn skin that is allowed, metres.
 * @returns The motion of each channel that slides, and the range that every sum of
 *   them at weights up to 1 stays in.
 */
export function deriveHumanJawSlides(
  jaws: readonly IHumanJawRig.IMotion[],
  jaw: AutoMovieQuaternionTuple,
  joint: string,
  accuracy: number,
): { motions: Map<string, IHumanChannelMotion>; range: IHumanHelper.ISlide } {
  const min: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const max: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const motions: Map<string, IHumanChannelMotion> = new Map();
  const least: number = leastHumanShift(accuracy);
  for (const { channel, rotation, residual } of jaws) {
    if (AutoMovieGeometryMath.hypot(...residual) <= least) continue;
    const [x, y, z, w]: AutoMovieQuaternionTuple = AutoMovieGeometrySolidQuaternion.multiply(rotation, jaw);
    const shift = AutoMovieGeometrySolidQuaternion.rotate([-x, -y, -z, w], residual);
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
      joint,
      flexion: 0,
      abduction: 0,
      twist: 0,
      translation,
    });
  }
  return { motions, range: { min, max } };
}
