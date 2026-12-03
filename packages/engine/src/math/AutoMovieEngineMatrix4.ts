import {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  type IAutoMovieMatrix4,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "./AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "./AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "./AutoMovieEngineVector3";

/**
 * Pure 4×4 matrix math in column-major order, element `m[col * 4 + row]`, the
 * storage order of glTF and `three.js`.
 *
 * The interface never exposes a matrix: nodes carry translation, rotation and
 * scale so every value stays animatable (`IAutoMovieTransform`). Composing a
 * hierarchy under non-uniform scale needs a real matrix product, because a
 * scaled parent rotating a child produces a shear that no translation, rotation
 * and scale triple can carry, so the engine composes world matrices here and
 * hands them to the renderer. Every function leaves its inputs unchanged and
 * returns a new value.
 */
export namespace AutoMovieEngineMatrix4 {
  /** Create a column-major four-by-four identity matrix. */
  export function identity(): number[] {
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  }

  /**
   * Build a column-major affine matrix that scales, rotates and then translates
   * a point.
   *
   * Supply a unit rotation quaternion. Scale is per source axis, and a zero
   * factor collapses its basis column. Translation is in the destination
   * frame.
   */
  export function compose(
    t: IAutoMovieVector3,
    r: IAutoMovieQuaternion,
    s: IAutoMovieVector3,
  ): number[] {
    const x2: number = r.x + r.x;
    const y2: number = r.y + r.y;
    const z2: number = r.z + r.z;
    const xx: number = r.x * x2;
    const xy: number = r.x * y2;
    const xz: number = r.x * z2;
    const yy: number = r.y * y2;
    const yz: number = r.y * z2;
    const zz: number = r.z * z2;
    const wx: number = r.w * x2;
    const wy: number = r.w * y2;
    const wz: number = r.w * z2;
    return [
      (1 - (yy + zz)) * s.x,
      (xy + wz) * s.x,
      (xz - wy) * s.x,
      0,
      (xy - wz) * s.y,
      (1 - (xx + zz)) * s.y,
      (yz + wx) * s.y,
      0,
      (xz + wy) * s.z,
      (yz - wx) * s.z,
      (1 - (xx + yy)) * s.z,
      0,
      t.x,
      t.y,
      t.z,
      1,
    ];
  }

  /**
   * Multiply two column-major four-by-four matrices into a fresh matrix.
   *
   * For transforms, the right-hand matrix acts first. Provide complete
   * matrices. Scalar products and sums retain binary64 rounding and range.
   */
  export function multiply(a: number[], b: number[]): number[] {
    const out: number[] = new Array<number>(16);
    for (let col: number = 0; col < 4; ++col)
      for (let row: number = 0; row < 4; ++row) {
        let sum: number = 0;
        for (let k: number = 0; k < 4; ++k)
          sum += a[k * 4 + row]! * b[col * 4 + k]!;
        out[col * 4 + row] = sum;
      }
    return out;
  }

  /**
   * Read a column-major affine matrix's translation into a fresh vector.
   *
   * For a world matrix, this is the world position of the matrix's local
   * origin.
   */
  export function position(m: number[]): IAutoMovieVector3 {
    return { x: m[12]!, y: m[13]!, z: m[14]! };
  }

  /**
   * Map a point through a column-major affine transform.
   *
   * Apply its three basis columns and translation. Supply a point in the source
   * frame and an affine matrix. The result is a fresh point in the destination
   * frame.
   */
  export function transformPoint(
    m: readonly number[],
    p: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return {
      x: m[0]! * p.x + m[4]! * p.y + m[8]! * p.z + m[12]!,
      y: m[1]! * p.x + m[5]! * p.y + m[9]! * p.z + m[13]!,
      z: m[2]! * p.x + m[6]! * p.y + m[10]! * p.z + m[14]!,
    };
  }

  /**
   * Map a direction through a column-major affine transform.
   *
   * Apply its three basis columns without the translation, so a scaled or
   * sheared basis also scales or shears the direction.
   *
   * @param m The column-major affine matrix.
   * @param d The direction in the source frame.
   * @returns The direction in the destination frame, not normalized.
   */
  export function transformDirection(
    m: readonly number[],
    d: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return {
      x: m[0]! * d.x + m[4]! * d.y + m[8]! * d.z,
      y: m[1]! * d.x + m[5]! * d.y + m[9]! * d.z,
      z: m[2]! * d.x + m[6]! * d.y + m[10]! * d.z,
    };
  }

  /**
   * Read translation, rotation and nonnegative scale from a column-major affine
   * matrix.
   *
   * Scale is the length of each basis column. For an ordinary unsheared
   * nonmirrored basis, composing these fields recovers the transform to
   * rounding. A collapsed basis is completed from its surviving directions,
   * with identity rotation when all axes collapse.
   *
   * Sheared or mirrored inputs give an approximate rotation. Subnormal columns
   * can amplify their stored directional error and skew the recovered
   * rotation.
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

  /*
   * Canonical X, Y and Z axes, the identity basis.
   */
  const AXES: readonly IAutoMovieVector3[] = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ];

  const MINIMUM_NORMAL_SCALE: number = 2 ** -1022;

  // Allow rounding from the input normalization, cross product and dot
  // product when deciding whether two resolved axes determine a proper basis.
  const BASIS_ROUNDOFF: number = 32 * Number.EPSILON;

  function isSubnormalScale(scale: number): boolean {
    return scale > 0 && scale < MINIMUM_NORMAL_SCALE;
  }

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

  function crossBasisColumn(
    columns: readonly (IAutoMovieVector3 | null)[],
    axis: number,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.cross(
      columns[(axis + 1) % 3]!,
      columns[(axis + 2) % 3]!,
    );
  }

  /*
   * Replaces each null (collapsed) column of a unit basis with its orthonormal
   * completion, leaving every present column unchanged.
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

  /*
   * The identity basis turned by the shortest arc that carries canonical axis
   * `axis` onto the unit vector `direction`, with that column set to
   * `direction` itself.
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
}
