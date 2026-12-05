import {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  type IAutoMovieMatrix4,
} from "@automovie/interface";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

/**
 * Split a column-major affine matrix into translation, rotation and nonnegative
 * scale.
 *
 * Scale is each basis column's length. A collapsed basis is completed from its
 * surviving directions, or takes the identity rotation when all collapse. A
 * sheared or mirrored basis gives an approximate rotation, and subnormal
 * columns can skew it.
 */
export function decompose(m: number[]): IAutoMovieMatrix4.IDecomposeResult {
  const sx: number = Math.hypot(m[0]!, m[1]!, m[2]!);
  const sy: number = Math.hypot(m[4]!, m[5]!, m[6]!);
  const sz: number = Math.hypot(m[8]!, m[9]!, m[10]!);
  const columns: (IAutoMovieVector3 | null)[] = [
    sx === 0 ? null : { x: m[0]! / sx, y: m[1]! / sx, z: m[2]! / sx },
    sy === 0 ? null : { x: m[4]! / sy, y: m[5]! / sy, z: m[6]! / sy },
    sz === 0 ? null : { x: m[8]! / sz, y: m[9]! / sz, z: m[10]! / sz },
  ];
  const [u, v, n]: IAutoMovieVector3[] = completeBasis(
    isSubnormalScale(sx) || isSubnormalScale(sy) || isSubnormalScale(sz)
      ? recoverSubnormalBasis(m, [sx, sy, sz], columns)
      : columns,
  ) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];

  // Rotation basis r[row][col]: column c is basis vector c.
  const r00: number = u.x;
  const r10: number = u.y;
  const r20: number = u.z;
  const r01: number = v.x;
  const r11: number = v.y;
  const r21: number = v.z;
  const r02: number = n.x;
  const r12: number = n.y;
  const r22: number = n.z;

  // three.js Quaternion.setFromRotationMatrix's Shepperd arithmetic, kept
  // instead of the shared basis reader so decomposition stays bit-identical
  // with the viewer, as compose does.
  const trace: number = r00 + r11 + r22;
  let x: number;
  let y: number;
  let z: number;
  let w: number;
  if (trace > 0) {
    const s: number = 0.5 / Math.sqrt(trace + 1);
    w = 0.25 / s;
    x = (r21 - r12) * s;
    y = (r02 - r20) * s;
    z = (r10 - r01) * s;
  } else if (r00 > r11 && r00 > r22) {
    const s: number = 2 * Math.sqrt(1 + r00 - r11 - r22);
    w = (r21 - r12) / s;
    x = 0.25 * s;
    y = (r01 + r10) / s;
    z = (r02 + r20) / s;
  } else if (r11 > r22) {
    const s: number = 2 * Math.sqrt(1 + r11 - r00 - r22);
    w = (r02 - r20) / s;
    x = (r01 + r10) / s;
    y = 0.25 * s;
    z = (r12 + r21) / s;
  } else {
    const s: number = 2 * Math.sqrt(1 + r22 - r00 - r11);
    w = (r10 - r01) / s;
    x = (r02 + r20) / s;
    y = (r12 + r21) / s;
    z = 0.25 * s;
  }
  return {
    position: { x: m[12]!, y: m[13]!, z: m[14]! },
    rotation: { x, y, z, w },
    scale: { x: sx, y: sy, z: sz },
  };
}

/** The canonical X, Y and Z axes. */
const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/** The smallest normal binary64 magnitude. */
const MINIMUM_NORMAL_SCALE: number = 2 ** -1022;

/**
 * Rounding allowance for deciding whether two resolved axes determine a proper
 * basis.
 *
 * Covers the input normalization, cross product and dot product.
 */
const BASIS_ROUNDOFF: number = 32 * Number.EPSILON;

/** Whether a column length is positive and subnormal. */
function isSubnormalScale(scale: number): boolean {
  return scale > 0 && scale < MINIMUM_NORMAL_SCALE;
}

/**
 * Recover the direction of the one subnormal basis column.
 *
 * Normalizes that column from its raw entries and, where the other columns
 * allow, rebuilds it or the missing column from a cross product so the basis
 * stays right-handed. Returns `columns` unchanged when not exactly one column
 * is subnormal or the resolved columns form no proper basis.
 */
function recoverSubnormalBasis(
  matrix: readonly number[],
  scales: readonly [number, number, number],
  columns: readonly (IAutoMovieVector3 | null)[],
): readonly (IAutoMovieVector3 | null)[] {
  const weakAxes: number[] = [0, 1, 2].filter((axis: number): boolean =>
    isSubnormalScale(scales[axis]!),
  );
  if (weakAxes.length !== 1) return columns;
  const weak: number = weakAxes[0]!;
  const at: number = 4 * weak;
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: matrix[at]!,
    y: matrix[at + 1]!,
    z: matrix[at + 2]!,
  });
  const result: (IAutoMovieVector3 | null)[] = columns.slice();
  result[weak] = direction;
  const next: number = (weak + 1) % 3;
  const after: number = (weak + 2) % 3;
  if (scales[next] === 0 && scales[after] === 0) return result;

  const missing: number =
    columns[0] === null
      ? 0
      : columns[1] === null
        ? 1
        : columns[2] === null
          ? 2
          : -1;
  if (missing < 0) {
    const alignment: number = AutoMovieEngineVector3.dot(
      columns[next]!,
      columns[after]!,
    );
    if (Math.abs(alignment) > BASIS_ROUNDOFF) return columns;
  }
  const replace: number = missing < 0 ? weak : missing;
  const cross: IAutoMovieVector3 = crossBasisColumn(result, replace);
  if (AutoMovieEngineVector3.length(cross) <= BASIS_ROUNDOFF) return columns;
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(cross);
  // The two strong axes determine handedness only when the represented
  // weak axis agrees with their cyclic cross product.
  if (
    missing < 0 &&
    AutoMovieEngineVector3.dot(normal, direction) <= BASIS_ROUNDOFF
  )
    return columns;
  result[replace] = normal;
  if (missing >= 0)
    result[weak] = AutoMovieEngineVector3.normalize(
      crossBasisColumn(result, weak),
    );
  return result;
}

/** Cross the two columns that cyclically follow `axis`. */
function crossBasisColumn(
  columns: readonly (IAutoMovieVector3 | null)[],
  axis: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.cross(
    columns[(axis + 1) % 3]!,
    columns[(axis + 2) % 3]!,
  );
}

/**
 * Replace each collapsed (null) column of a unit basis with its orthonormal
 * completion.
 *
 * Keeps every present column.
 */
function completeBasis(
  columns: readonly (IAutoMovieVector3 | null)[],
): IAutoMovieVector3[] {
  const present: number[] = [0, 1, 2].filter(
    (axis: number): boolean => columns[axis] !== null,
  );
  if (present.length === 3) return columns as IAutoMovieVector3[];
  if (present.length === 2) {
    const missing: number = 3 - present[0]! - present[1]!;
    const next: IAutoMovieVector3 = columns[(missing + 1) % 3]!;
    const after: IAutoMovieVector3 = columns[(missing + 2) % 3]!;
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      next,
      after,
    );
    // Parallel survivors span one direction only, like a single survivor.
    if (AutoMovieEngineVector3.length(normal) === 0)
      return alignedBasis((missing + 1) % 3, next);
    const completed: IAutoMovieVector3[] =
      columns.slice() as IAutoMovieVector3[];
    completed[missing] = AutoMovieEngineVector3.normalize(normal);
    return completed;
  }
  if (present.length === 1)
    return alignedBasis(present[0]!, columns[present[0]!]!);
  return AXES.slice();
}

/**
 * Turn the identity basis by the shortest arc that carries axis `axis` onto
 * `direction`.
 *
 * Sets that column to `direction` exactly.
 */
function alignedBasis(
  axis: number,
  direction: IAutoMovieVector3,
): IAutoMovieVector3[] {
  const turn: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
    AXES[axis]!,
    direction,
  );
  return AXES.map(
    (canonical: IAutoMovieVector3, at: number): IAutoMovieVector3 =>
      at === axis
        ? direction
        : AutoMovieEngineQuaternion.rotateVector(turn, canonical),
  );
}
