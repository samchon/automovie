import { type IAutoMovieFitRigidMeshTransform } from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import {
  atan2Binary64,
  cosBinary64,
  sinBinary64,
} from "../../binary64/binary64Operations";
import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
import { repeats } from "../../numeric-search/repeats";

/**
 * Prepare the fit of a proper rotation and translation from the vertices of a
 * reference mesh to the corresponding ones of a target, which the reader
 * takes.
 * The facial basis builder uses this to perform a shape-edited rigid
 * component without allowing expression targets to scale, shear or reflect
 * its geometry. Inputs are flat XYZ buffers in the same units, and a
 * nonempty, unique selection indexes both. Selected coordinates must exist
 * and be finite. The inputs are read without modification. Unrepresentable
 * centring throws. Apply the returned rotation to a point minus
 * referenceCenter, then add targetCenter. Centered application avoids
 * cancellation between a large translation and a rotated absolute
 * coordinate.
 *
 * Horn's absolute-orientation method (JOSA A 4, 1987, pp. 629-642, section 4)
 * maximizes q^T N q for a unit quaternion. N is symmetric 4 by 4; its largest
 * eigenvector gives the least-squares proper rotation. Scale is fixed at one.
 * Cyclic Jacobi rotations diagonalize N to floating precision. Normalizing
 * the centered clouds before their products keeps covariance representable
 * across coordinate scales; normalizing covariance stabilizes the solve.
 * Repeated maximal eigenvalues have multiple optimal rotations; the fixed
 * sweep and first-maximum ordering select one deterministically. A collapsed
 * covariance selects identity and the centroid translation. This fit is
 * geometric, and establishes neither a physiological joint trajectory nor
 * nonpenetration.
 */
export function prepareFitRigidMeshTransform(
  reference: readonly number[],
  vertices: readonly number[],
): (target: readonly number[]) => IAutoMovieFitRigidMeshTransform.IResult {
  if (
    reference.length % 3 !== 0 ||
    vertices.length === 0 ||
    vertices.some(
      (vertex: number, at: number): boolean =>
        repeats(vertices, vertex, at),
    ) ||
    vertices.some((v: number): boolean => v < 0 || v * 3 >= reference.length)
  )
    throw new Error(
      "Rigid fitting needs aligned XYZ and distinct resident vertices.",
    );
  const referenceLength: number = reference.length;
  const selected: readonly number[] = vertices.slice();
  const a: number[] = rigidCentroid(reference, selected);
  // Positive uniform rescaling of either cloud leaves the maximizing rotation
  // unchanged. Normalize before multiplication to avoid overflow and underflow.
  const referenceScale: number = rigidScale(reference, selected, a);
  const referenceDivisor: number = referenceScale === 0 ? 1 : referenceScale;
  const normalizedReference: Float64Array = new Float64Array(selected.length * 3);
  for (let k: number = 0; k < selected.length; ++k) {
    const vertex: number = selected[k]!;
    normalizedReference[3 * k] = (reference[3 * vertex]! - a[0]!) / referenceDivisor;
    normalizedReference[3 * k + 1] = (reference[3 * vertex + 1]! - a[1]!) / referenceDivisor;
    normalizedReference[3 * k + 2] = (reference[3 * vertex + 2]! - a[2]!) / referenceDivisor;
  }
  return (
    target: readonly number[],
  ): IAutoMovieFitRigidMeshTransform.IResult => {
    if (referenceLength !== target.length)
      throw new Error(
        "Rigid fitting needs aligned XYZ and distinct resident vertices.",
      );
    const b: number[] = rigidCentroid(target, selected);
    const targetScale: number = rigidScale(target, selected, b);
    const targetDivisor: number = targetScale === 0 ? 1 : targetScale;
    const h: number[] = new Array<number>(9).fill(0);
    for (let k: number = 0; k < selected.length; ++k) {
      const vertex: number = selected[k]!;
      for (let i: number = 0; i < 3; i++) {
        const refVal: number = normalizedReference[3 * k + i]!;
        for (let j: number = 0; j < 3; j++)
          h[3 * i + j] +=
            refVal * ((target[3 * vertex + j]! - b[j]!) / targetDivisor);
      }
    }
    const scale: number = Math.max(...h.map(Math.abs));
    const divisor: number = scale === 0 ? 1 : scale;
    const [xx, xy, xz, yx, yy, yz, zx, zy, zz]: number[] = h.map(
      (x: number): number => x / divisor,
    );
    // Scalar-first quaternion convention here; convert to glTF order on return.
    const n: number[] = [
      xx + yy + zz,
      yz - zy,
      zx - xz,
      xy - yx,
      yz - zy,
      xx - yy - zz,
      xy + yx,
      zx + xz,
      zx - xz,
      xy + yx,
      -xx + yy - zz,
      yz + zy,
      xy - yx,
      zx + xz,
      yz + zy,
      -xx - yy + zz,
    ];
    const vectors: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    for (let sweep: number = 0; sweep < 24; sweep++) {
      let changed: boolean = false;
      for (let p: number = 0; p < 4; p++)
        for (let q: number = p + 1; q < 4; q++) {
          const pq: number = n[4 * p + q];
          if (Math.abs(pq) <= Number.EPSILON) continue;
          changed = true;
          const pp: number = n[4 * p + p];
          const qq: number = n[4 * q + q];
          const angle: number = atan2Binary64(2 * pq, qq - pp) / 2;
          const c: number = cosBinary64(angle);
          const s: number = sinBinary64(angle);
          for (let k: number = 0; k < 4; k++) {
            if (k !== p && k !== q) {
              const kp: number = n[4 * k + p];
              const kq: number = n[4 * k + q];
              n[4 * k + p] = c * kp - s * kq;
              n[4 * p + k] = n[4 * k + p];
              n[4 * k + q] = s * kp + c * kq;
              n[4 * q + k] = n[4 * k + q];
            }
            const vp: number = vectors[4 * k + p];
            const vq: number = vectors[4 * k + q];
            vectors[4 * k + p] = c * vp - s * vq;
            vectors[4 * k + q] = s * vp + c * vq;
          }
          n[4 * p + p] = c * c * pp - 2 * s * c * pq + s * s * qq;
          n[4 * q + q] = s * s * pp + 2 * s * c * pq + c * c * qq;
          n[4 * p + q] = 0;
          n[4 * q + p] = 0;
        }
      if (!changed) break;
    }
    let largest: number = 0;
    for (let i: number = 1; i < 4; i++)
      if (n[4 * i + i] > n[4 * largest + largest]) largest = i;
    return {
      rotation: AutoMovieGeometryQuaternion.normalize({
        w: vectors[largest],
        x: vectors[4 + largest],
        y: vectors[8 + largest],
        z: vectors[12 + largest],
      }),
      referenceCenter: { x: a[0], y: a[1], z: a[2] },
      targetCenter: { x: b[0], y: b[1], z: b[2] },
    };
  };
}

/**
 * One centroid sum or centred difference, refused where it overflows.
 */
function admitCentroidTerm(result: number): number {
  if (overflowsBinary64(result))
    throw new Error("Rigid fitting overflowed its coordinate arithmetic.");
  return result;
}

/**
 * The centroid of the selected vertices of one cloud.
 */
function rigidCentroid(
  cloud: readonly number[],
  vertices: readonly number[],
): number[] {
  const centre: number[] = [0, 0, 0];
  for (const vertex of vertices)
    for (let k: number = 0; k < 3; k++)
      centre[k] = admitCentroidTerm(
        centre[k] +
          admitCentroidTerm(cloud[3 * vertex + k] / vertices.length),
      );
  return centre;
}

/**
 * The largest coordinate of the selected vertices about their centre.
 */
function rigidScale(
  cloud: readonly number[],
  vertices: readonly number[],
  centre: readonly number[],
): number {
  let scale: number = 0;
  for (const vertex of vertices)
    for (let k: number = 0; k < 3; k++)
      scale = Math.max(
        scale,
        Math.abs(admitCentroidTerm(cloud[3 * vertex + k] - centre[k])),
      );
  return scale;
}
