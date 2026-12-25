import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieResolvedContact,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IContactLoad } from "./IContactLoad";

const NONE: Vector = { x: 0, y: 0, z: 0 };

/**
 * Tell the force of a contact and where it presses from the forces of its corners.
 *
 * It presses at the mean of the corners, each by its push along the normal. What turns
 * about that point stays as a moment.
 */
export function gatherCornerLoad(
  { corners, normal }: Pick<IAutoMovieResolvedContact, "corners" | "normal">,
  forces: readonly Vector[],
): IContactLoad {
  const pressed: readonly number[] = forces.map((one) => (normal
    ? Math.max(0, V.dot(one, normal))
    : V.length(one)));
  const whole: number = pressed.reduce((sum, one) => sum + one, 0);
  const point: Vector = whole > 0
    ? corners.reduce(
        (sum, corner, index) =>
          V.addScaled(sum, corner, pressed[index]! / whole),
        NONE,
      )
    : V.mean(corners);
  return {
    force: forces.reduce((sum, one) => V.add(sum, one), NONE),
    point,
    moment: forces.reduce(
      (sum, one, corner) =>
        V.add(sum, V.cross(V.subtract(corners[corner]!, point), one)),
      NONE,
    ),
  };
}
