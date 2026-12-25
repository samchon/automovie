import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigBend,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The direction in the world in which a rule wants the named joint of a chain.
 *
 * A stated direction turns with the link at which the chain begins. In the plane of travel
 * it is laid into the plane of the speed and the vertical. Measured rows count by the
 * inverse square of their distance from the held end, so there is no jump between them.
 *
 * @param rotation Attitude of the link at which the chain begins.
 * @param place The held end in the axes of that link, metres.
 * @param travel Velocity of the body in the world, or `null` while it stands.
 */
export function bendDirection(
  rule: IAutoMovieRigBend,
  rotation: IAutoMovieQuaternion,
  place: IAutoMovieVector3,
  travel: IAutoMovieVector3 | null,
): IAutoMovieVector3 {
  const { add, cross, dot, length, scale, subtract } = AutoMovieGeometryVector3;
  const { rotateVector } = AutoMovieGeometryQuaternion;
  if (rule.type === "table") {
    let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const { place: at, direction } of rule.rows) {
      const apart: IAutoMovieVector3 = subtract(place, at);
      const square: number = dot(apart, apart);
      if (square < AT_ROW) return rotateVector(rotation, direction);
      sum = add(sum, scale(direction, 1 / square));
    }
    const size: number = length(sum);
    // Directions that cancel each other out leave no wish.
    return size > 0 ? rotateVector(rotation, scale(sum, 1 / size)) : sum;
  }
  const stated: IAutoMovieVector3 = rotateVector(rotation, rule.direction);
  if (rule.type === "toward" || travel === null) return stated;
  const across: IAutoMovieVector3 = cross(travel, { x: 0, y: 1, z: 0 });
  const wide: number = length(across);
  if (wide < NO_DIRECTION * length(travel)) return stated;
  const normal: IAutoMovieVector3 = scale(across, 1 / wide);
  const laid: IAutoMovieVector3 = subtract(
    stated,
    scale(normal, dot(normal, stated)),
  );
  const size: number = length(laid);
  return size < NO_DIRECTION ? stated : scale(laid, 1 / size);
}

/** Squared metres below which a measured place counts alone. */
const AT_ROW: number = 1e-18;

/** Length below which a direction is none, of unit vectors. */
const NO_DIRECTION: number = 1e-6;
