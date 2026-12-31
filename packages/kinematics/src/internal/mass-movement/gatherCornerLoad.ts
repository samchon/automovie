import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IContactLoad } from "./IContactLoad";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Tell the force of a contact and where it presses from the forces of its corners.
 *
 * It presses at the mean of the corners, each by its push along the normal. What turns
 * about that point stays as a moment.
 */
export function gatherCornerLoad(
  { corners, normal }: Pick<IAutoMovieResolvedContact, "corners" | "normal">,
  forces: readonly IAutoMovieVector3[],
): IContactLoad {
  const pressed: readonly number[] = forces.map((one) => (normal
    ? Math.max(0, AutoMovieGeometryVector3.dot(one, normal))
    : AutoMovieGeometryVector3.length(one)));
  const whole: number = pressed.reduce((sum, one) => sum + one, 0);
  const point: IAutoMovieVector3 = whole > 0
    ? corners.reduce(
        (sum, corner, index) =>
          AutoMovieGeometryVector3.addScaled(sum, corner, pressed[index]! / whole),
        NONE,
      )
    : AutoMovieGeometryVector3.mean(corners);
  return {
    force: forces.reduce((sum, one) => AutoMovieGeometryVector3.add(sum, one), NONE),
    point,
    moment: forces.reduce(
      (sum, one, corner) =>
        AutoMovieGeometryVector3.add(sum, AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(corners[corner]!, point), one)),
      NONE,
    ),
  };
}
