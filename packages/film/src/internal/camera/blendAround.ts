import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Blend two camera poses around a region centre.
 *
 * Blends the unit direction from the centre to the camera along the shorter
 * great-circle arc, the logarithm of the distance, and the centre's place in
 * the picture, keeping roll from the spherical linear blend of the two
 * orientations. Returns null when either camera coincides with the centre, the
 * two directions from the centre are opposite, or the centre does not lie in
 * front of both cameras.
 *
 * @reference [Shoemake, "Animating Rotation with Quaternion Curves"](https://doi.org/10.1145/325334.325242):
 *   spherical linear interpolation of base camera roll
 * @reference [Rodrigues' rotation formula](https://en.wikipedia.org/wiki/Rodrigues%27_rotation_formula):
 *   great-circle rotation of the unit orbit direction
 */
export function blendAround(
  left: IAutoMovieResolvedCamera,
  right: IAutoMovieResolvedCamera,
  centre: IAutoMovieVector3,
  share: number,
): IAutoMovieResolvedCamera | null {
  const v: typeof AutoMovieGeometryVector3 = AutoMovieGeometryVector3;
  const q: typeof AutoMovieGeometryQuaternion = AutoMovieGeometryQuaternion;
  const v0: IAutoMovieVector3 = v.subtract(left.position, centre);
  const v1: IAutoMovieVector3 = v.subtract(right.position, centre);
  const d0: number = v.length(v0);
  const d1: number = v.length(v1);
  // The distance of a camera far from the centre can overflow.
  if (d0 === 0 || d1 === 0 || d0 === Infinity || d1 === Infinity) return null;
  const u0: IAutoMovieVector3 = v.scale(v0, 1 / d0);
  const u1: IAutoMovieVector3 = v.scale(v1, 1 / d1);
  const dot: number = Math.max(-1, Math.min(1, v.dot(u0, u1)));
  const cross: IAutoMovieVector3 = v.cross(u0, u1);
  const sinA: number = v.length(cross);
  if (dot < 0 && sinA <= ANTIPODE_SINE_LIMIT) return null;
  let direction: IAutoMovieVector3;
  if (sinA === 0) {
    direction = u0;
  } else {
    const angle: number = AutoMovieGeometryMath.atan2(sinA, dot);
    const axis: IAutoMovieVector3 = v.scale(cross, 1 / sinA);
    const turned: number = angle * share;
    direction = v.normalize(
      v.add(
        v.scale(u0, AutoMovieGeometryMath.cos(turned)),
        v.scale(v.cross(axis, u0), AutoMovieGeometryMath.sin(turned)),
      ),
    );
  }
  const distance: number =
    d0 === d1
      ? d0
      : AutoMovieGeometryMath.exp(
          (1 - share) * AutoMovieGeometryMath.log(d0) +
            share * AutoMovieGeometryMath.log(d1),
        );
  const position: IAutoMovieVector3 = v.add(
    centre,
    v.scale(direction, distance),
  );
  // The exponential and the sum with a distant centre can overflow.
  if (
    distance === Infinity ||
    Math.abs(position.x) === Infinity ||
    Math.abs(position.y) === Infinity ||
    Math.abs(position.z) === Infinity
  )
    return null;

  const r0: IAutoMovieVector3 = q.rotateVector(
    q.inverse(left.rotation),
    v.scale(u0, -1),
  );
  const r1: IAutoMovieVector3 = q.rotateVector(
    q.inverse(right.rotation),
    v.scale(u1, -1),
  );
  if (r0.z >= 0 || r1.z >= 0) return null;
  const tx0: number = r0.x / -r0.z;
  const ty0: number = r0.y / -r0.z;
  const tx1: number = r1.x / -r1.z;
  const ty1: number = r1.y / -r1.z;
  // The tangent of a centre at the very side of a camera can overflow.
  if (
    [tx0, ty0, tx1, ty1].some((slope): boolean => Math.abs(slope) === Infinity)
  )
    return null;
  const ray: IAutoMovieVector3 = v.normalize({
    x: tx0 + (tx1 - tx0) * share,
    y: ty0 + (ty1 - ty0) * share,
    z: -1,
  });
  const target: IAutoMovieVector3 = v.scale(direction, -1);
  const base: IAutoMovieQuaternion = q.prepareSlerp(
    left.rotation,
    right.rotation,
  )(share);
  const current: IAutoMovieVector3 = q.rotateVector(base, ray);
  const alignCross: IAutoMovieVector3 = v.cross(current, target);
  const alignDot: number = v.dot(current, target);
  const alignSin: number = v.length(alignCross);
  if (alignDot < 0 && alignSin <= ANTIPODE_SINE_LIMIT) return null;
  const rotation: IAutoMovieQuaternion =
    alignSin === 0
      ? base
      : q.normalize(
          q.multiply(
            q.normalize({
              ...alignCross,
              w:
                alignDot < 0
                  ? v.dot(alignCross, alignCross) / (1 - alignDot)
                  : 1 + alignDot,
            }),
            base,
          ),
        );
  return { position, rotation };
}

/**
 * Dimensionless sine limit (`1e-12`, ~2e-7 arcsec) below which two oppositely
 * directed unit vectors (`dot < 0`) are treated as antipodal so the cross-
 * product axis stays well-conditioned above binary64 unit roundoff (`2^-52`).
 * At or below this limit {@link blendAround} returns `null` because no unique
 * shortest great-circle arc or minimal aligning rotation exists.
 */
const ANTIPODE_SINE_LIMIT: number = 1e-12;
