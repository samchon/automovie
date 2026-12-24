import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/**
 * A canonical ankle has no twist. In the default joint order its lateral
 * axis must therefore be perpendicular to the shin's forward axis
 * (prepareScoreDecomposedJointRotation, m10). With hip-to-ankle unit ray d,
 * bend direction p and shin angle a from d, that axis is d sin(a) + p cos(a).
 * Solve the dot product on the unit circle perpendicular to d and keep the
 * forward branch. See ik-geo a3a1675e1f01 matlab/+subproblem/sp_4.m:26-50
 * and +subproblem_setups/sp_4.m. The limb fit still admits all joint limits.
 */
export function footBend(
  hip: Vector,
  foot: Frame,
  thigh: number,
  shin: number,
  preferred: Vector,
): Vector {
  const ray: Vector = V.subtract(foot.position, hip);
  const length: number = V.length(ray);
  if (!(length > 0)) return preferred;
  const d: Vector = V.normalize(ray);
  const lateral: Vector = Q.rotateVector(foot.rotation, { x: 1, y: 0, z: 0 });
  const forward: Vector = V.cross(d, lateral);
  const span: number = V.length(forward);
  const scale: number = Math.max(thigh, shin, length);
  const a: number = thigh /
    scale, b: number = shin /
    scale, c: number = length /
    scale;
  const cosine: number = Math.min(1, (b * b + c * c - a * a) / (2 * b * c));
  if (!(cosine > 0 && span > 0)) return preferred;
  const across: number = -V.dot(d, lateral) * Math.sqrt((1 - cosine) * (1 + cosine)) /
    (cosine *
    span);
  if (!(Math.abs(across) <= 1)) return preferred;
  const along: Vector = V.normalize(forward);
  const pole: Vector = V.addScaled(
    V.scale(along, Math.sqrt((1 - across) * (1 + across))),
    V.cross(along, d),
    across,
  );
  return V.addScaled(hip, pole, thigh);
}
