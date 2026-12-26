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
 * Compute camera orientation aiming `track` toward `target` with an optional
 * up guide, without substituting for a collinear up guide or antipodal arc.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the matrix of a look and
 * its rotation
 */
export function aimRotation(
  origin: IAutoMovieResolvedCamera,
  target: IAutoMovieVector3,
  track: IAutoMovieVector3,
  up: IAutoMovieVector3 | null,
): IAutoMovieQuaternion | null {
  const v: typeof AutoMovieGeometryVector3 = AutoMovieGeometryVector3;
  const q: typeof AutoMovieGeometryQuaternion = AutoMovieGeometryQuaternion;
  const direction: IAutoMovieVector3 = v.subtract(target, origin.position);
  if (!(v.length(direction) > 0 && v.length(track) > 0)) return null;
  const to: IAutoMovieVector3 = v.normalize(direction);
  const from: IAutoMovieVector3 = v.normalize(track);
  if (!up) {
    const world: IAutoMovieVector3 = q.rotateVector(origin.rotation, from);
    const cross: IAutoMovieVector3 = v.cross(world, to);
    const dot: number = v.dot(world, to);
    if (v.length(cross) === 0) return dot > 0 ? origin.rotation : null;
    const w: number = dot < 0 ? v.dot(cross, cross) / (1 - dot) : 1 + dot;
    return q.normalize(
      q.multiply(q.normalize({ ...cross, w }), origin.rotation),
    );
  }
  function basis(
    axis: IAutoMovieVector3,
    guide: IAutoMovieVector3,
  ): IAutoMovieQuaternion | null {
    const z: IAutoMovieVector3 = v.scale(axis, -1);
    const right: IAutoMovieVector3 = v.cross(guide, z);
    if (!(v.length(right) > 0)) return null;
    const x: IAutoMovieVector3 = v.normalize(right);
    return AutoMovieGeometryMath.quaternionFromBasis(x, v.cross(z, x), z);
  }
  const local: IAutoMovieQuaternion | null = basis(from, { x: 0, y: 1, z: 0 });
  const world: IAutoMovieQuaternion | null = basis(to, up);
  return local && world ? q.multiply(world, q.inverse(local)) : null;
}
