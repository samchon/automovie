import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Decompose rigid-body contact motion between two consecutive poses `from` and `to` into:
 *
 * 1. **True material-point slip**: tangential displacement of the body's material point located at
 *    the local contact midpoint `w = (fromLocal + toLocal) / 2`, i.e. `proj_T(B(w) - A(w))`.
 *    For pure rolling without slip this vanishes even while the contact patch migrates.
 * 2. **Contact-patch migration**: tangential shift of where contact occurs on the surface,
 *    `proj_T((B(v) - A(u)) - (B(w) - A(w)))`, satisfying the exact vector identity
 *    `materialSlip + patchMigration === patchDisplacement`.
 * 3. **Candidate-vertex maximum tangential speed**: maximum tangential speed across all tied
 *    local contact vertices `c_i`, `max_i ||proj_T(B(c_i) - A(c_i))|| / dt`, catching spin-in-place
 *    edge rub where the centroid material slip is zero.
 */
export function measureContactSlip(
  props: measureContactSlip.IProps,
): measureContactSlip.IResult {
  const {
    from,
    to,
    fromLocal,
    toLocal,
    normal,
    duration,
    candidates = [],
  } = props;

  // Normalize support normal once.
  const nLen: number = Math.sqrt(normal.x * normal.x + normal.y * normal.y + normal.z * normal.z);
  const nx: number = nLen > 0 ? normal.x / nLen : 0;
  const ny: number = nLen > 0 ? normal.y / nLen : 1;
  const nz: number = nLen > 0 ? normal.z / nLen : 0;

  const projectTangent = (dx: number, dy: number, dz: number): IAutoMovieVector3 => {
    const dot: number = dx * nx + dy * ny + dz * nz;
    return {
      x: dx - dot * nx,
      y: dy - dot * ny,
      z: dz - dot * nz,
    };
  };

  // Patch endpoints A(u) and B(v).
  const au: IAutoMovieVector3 = applyTransform(from, fromLocal);
  const bv: IAutoMovieVector3 = applyTransform(to, toLocal);
  const patchDisplacement: IAutoMovieVector3 = projectTangent(
    bv.x - au.x,
    bv.y - au.y,
    bv.z - au.z,
  );

  // Midpoint material particle w = (u + v) / 2 evaluated at both poses: B(w) - A(w).
  const midpoint: IAutoMovieVector3 = {
    x: 0.5 * (fromLocal.x + toLocal.x),
    y: 0.5 * (fromLocal.y + toLocal.y),
    z: 0.5 * (fromLocal.z + toLocal.z),
  };
  // Compare the computed midpoint, since adding equal inputs can overflow.
  const aw = samePoint(fromLocal, midpoint) ? au : applyTransform(from, midpoint);
  const bw = samePoint(toLocal, midpoint) ? bv : applyTransform(to, midpoint);
  const materialSlip = aw === au && bw === bv
    ? patchDisplacement
    : projectTangent(bw.x - aw.x, bw.y - aw.y, bw.z - aw.z);

  // Exact residual decomposition: patchMigration = patchDisplacement - materialSlip.
  const patchMigration: IAutoMovieVector3 = {
    x: patchDisplacement.x - materialSlip.x,
    y: patchDisplacement.y - materialSlip.y,
    z: patchDisplacement.z - materialSlip.z,
  };

  const invDt: number = duration > 0 ? 1 / duration : 0;
  const materialSlipDistance: number = vectorLength(materialSlip);
  const patchMigrationDistance: number = vectorLength(patchMigration);
  const patchDisplacementDistance = materialSlip === patchDisplacement
    ? materialSlipDistance
    : vectorLength(patchDisplacement);

  let maxCandidateDistance: number = materialSlipDistance;
  let candidateEvaluations: number = 0;
  for (let i: number = 0; i < candidates.length; ++i) {
    const local: IAutoMovieVector3 = candidates[i]!;
    ++candidateEvaluations;
    if (samePoint(local, midpoint)) continue;
    const a = samePoint(local, fromLocal) ? au : applyTransform(from, local);
    const b = samePoint(local, toLocal) ? bv : applyTransform(to, local);
    const tangent: IAutoMovieVector3 = projectTangent(b.x - a.x, b.y - a.y, b.z - a.z);
    const dist: number = vectorLength(tangent);
    if (dist > maxCandidateDistance) maxCandidateDistance = dist;
  }

  return {
    materialSlip,
    patchMigration,
    patchDisplacement,
    materialSlipDistance,
    patchMigrationDistance,
    patchDisplacementDistance,
    materialSlipSpeed: materialSlipDistance * invDt,
    patchMigrationSpeed: patchMigrationDistance * invDt,
    maxCandidateSpeed: maxCandidateDistance * invDt,
    candidateEvaluations,
  };
}

export namespace measureContactSlip {
  /** Inputs for decomposing one contact interval between two rigid poses. */
  export interface IProps {
    /** Rigid pose of the contacting link at the start of the interval. */
    readonly from: IAutoMovieRigidTransform;

    /** Rigid pose of the contacting link at the end of the interval. */
    readonly to: IAutoMovieRigidTransform;

    /** Link-local contact point/centroid at the start of the interval. */
    readonly fromLocal: IAutoMovieVector3;

    /** Link-local contact point/centroid at the end of the interval. */
    readonly toLocal: IAutoMovieVector3;

    /** Support surface outward unit normal (normalized internally). */
    readonly normal: IAutoMovieVector3;

    /** Time interval between `from` and `to`, in seconds (> 0). */
    readonly duration: number;

    /** Optional tied contact-patch vertices in link-local coordinates for spin/rub detection. */
    readonly candidates?: readonly IAutoMovieVector3[];
  }

  /** Tangential contact-motion decomposition and speed bounds. */
  export interface IResult {
    /** True tangential material-point displacement `proj_T(B(w) - A(w))` at local midpoint `w` (m). */
    readonly materialSlip: IAutoMovieVector3;

    /** Tangential contact-patch migration `patchDisplacement - materialSlip` (m). */
    readonly patchMigration: IAutoMovieVector3;

    /** Total tangential contact-patch displacement `proj_T(B(v) - A(u))` (m). */
    readonly patchDisplacement: IAutoMovieVector3;

    /** Magnitude of true material-point slip (m). */
    readonly materialSlipDistance: number;

    /** Magnitude of contact-patch migration (m). */
    readonly patchMigrationDistance: number;

    /** Magnitude of total contact-patch displacement (m). */
    readonly patchDisplacementDistance: number;

    /** True material-point slip speed (m/s). */
    readonly materialSlipSpeed: number;

    /** Contact-patch migration speed (m/s). */
    readonly patchMigrationSpeed: number;

    /** Maximum tangential speed over midpoint and all tied candidate vertices (m/s). */
    readonly maxCandidateSpeed: number;

    /** Exact number of candidate vertices evaluated (linear in `candidates.length`). */
    readonly candidateEvaluations: number;
  }
}

/** Transform a link-local point into world space using `position + q * local * q^-1`. */
function applyTransform(
  { position, rotation }: IAutoMovieRigidTransform,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  const rotated: IAutoMovieVector3 = rotateVector(rotation, local);
  return {
    x: position.x + rotated.x,
    y: position.y + rotated.y,
    z: position.z + rotated.z,
  };
}

/** Rotate vector `v` by unit quaternion `q` using `v + 2 * (q.xyz x (q.xyz x v + q.w * v))`. */
function rotateVector(
  q: IAutoMovieQuaternion,
  v: IAutoMovieVector3,
): IAutoMovieVector3 {
  const tx: number = 2 * (q.y * v.z - q.z * v.y);
  const ty: number = 2 * (q.z * v.x - q.x * v.z);
  const tz: number = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + (q.y * tz - q.z * ty),
    y: v.y + q.w * ty + (q.z * tx - q.x * tz),
    z: v.z + q.w * tz + (q.x * ty - q.y * tx),
  };
}

function samePoint(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return a === b || (Object.is(a.x, b.x) && Object.is(a.y, b.y) && Object.is(a.z, b.z));
}

function vectorLength(v: IAutoMovieVector3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}
