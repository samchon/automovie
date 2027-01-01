import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { compareSeparationGaps } from "../shape-separation/compareSeparationGaps";
import { withinSurfaceRadius } from "../surface-tree/withinSurfaceRadius";
import type { IExactTriangleWitness } from "../triangle-geometry/IExactTriangleWitness";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import { exactTriangleWitness } from "../triangle-geometry/exactTriangleWitness";

/** One query, with exact projection deferred until two residual intervals meet. */
export function prepareMeshDistance(
  indices: ArrayLike<number>, positions: ArrayLike<number>, x: number, y: number, z: number,
) {
  const corners: number[] = [];
  const weights = new Float64Array(3);
  let current = -1;
  function load(face: number): void {
    if (current === face) return;
    for (let i = 0; i < 3; ++i) {
      const at = 3 * indices[3 * face + i]!;
      corners[3 * i] = positions[at]!;
      corners[3 * i + 1] = positions[at + 1]!;
      corners[3 * i + 2] = positions[at + 2]!;
    }
    current = face;
  }
  function exact(trial: Trial): IExactTriangleWitness {
    if (!trial.witness) {
      load(trial.face);
      trial.witness = exactTriangleWitness(corners, 0, 3, 6, x, y, z);
    }
    return trial.witness;
  }
  function measure(face: number): Trial {
    load(face);
    const ax = corners[0]!, ay = corners[1]!, az = corners[2]!;
    const distance = closestPointOnTriangle(x, y, z, ax, ay, az,
      corners[3]!, corners[4]!, corners[5]!, corners[6]!, corners[7]!, corners[8]!, weights);
    const size = Math.abs(x - ax) + Math.abs(y - ay) + Math.abs(z - az) +
      Math.abs(corners[3]! - ax) + Math.abs(corners[4]! - ay) + Math.abs(corners[5]! - az) +
      Math.abs(corners[6]! - ax) + Math.abs(corners[7]! - ay) + Math.abs(corners[8]! - az);
    // closestPointOnTriangle promises 2^-40 times the squared component sum.
    // Double this for rounding the sum, residual and interval endpoints.
    const error = 8192 * Number.EPSILON * size * size + 16 * Number.MIN_VALUE;
    // A saturated square is not a lower bound for comparing two remote faces.
    const low = distance < Infinity && distance > error ? distance - error : 0;
    return { face, distance, low, high: distance + error };
  }
  function within(trial: Trial, radius: number, inclusive: boolean = true): boolean {
    if (radius === Infinity) return true;
    if (radius < 0) return false;
    const square = radius * radius;
    // A squared radius can overflow before the distance is compared.
    if (square === Infinity) return withinSurfaceRadius(exact(trial), radius, inclusive);
    const margin = Number.EPSILON * square + Number.MIN_VALUE;
    if (trial.high < square - margin) return true;
    if (trial.low > square + margin) return false;
    return withinSurfaceRadius(exact(trial), radius, inclusive);
  }
  function below(trial: Trial, limit: number): boolean {
    if (limit === Infinity || trial.high < limit) return true;
    if (limit <= trial.low) return false;
    const { residual, denominator } = exact(trial);
    const { significand, exponent } = decomposeFiniteBinary64(limit);
    return exponent < 0
      ? (residual << BigInt(-exponent)) < significand * denominator
      : residual < (significand * denominator << BigInt(exponent));
  }
  function gap(trial: Trial, offset: number) {
    const { residual, denominator } = exact(trial);
    if (offset === 0) return { squared: residual * denominator, denominator, scale: 0, radius: 0n };
    const { significand, exponent } = decomposeFiniteBinary64(offset);
    const scale = Math.min(0, exponent);
    return {
      squared: residual * denominator << BigInt(-2 * scale), denominator, scale,
      radius: significand * denominator << BigInt(exponent - scale),
    };
  }
  function compare(a: Trial, b: Trial, offsets?: Float64Array): number {
    const left = offsets?.[a.face] ?? 0, right = offsets?.[b.face] ?? 0;
    if (left === right) {
      if (a.low > b.high) return 1;
      if (a.high < b.low) return -1;
      const first = exact(a), second = exact(b);
      const diff = first.residual * second.denominator - second.residual * first.denominator;
      return diff < 0n ? -1 : diff > 0n ? 1 : 0;
    }
    if (farther(a.low, left, b.high, right)) return 1;
    if (farther(b.low, right, a.high, left)) return -1;
    return compareSeparationGaps(gap(a, left), gap(b, right));
  }
  // Enclose both roots before subtracting unequal offsets. Subtraction
  // itself is monotone, so a strict separation of the endpoints suffices.
  function farther(low: number, left: number, high: number, right: number): boolean {
    const a = Math.sqrt(low), b = Math.sqrt(high);
    return a - Number.EPSILON * a - left > b + Number.EPSILON * b - right;
  }
  return { measure, within, below, compare, farther, weights };
}

interface Trial {
  readonly face: number;
  readonly distance: number;
  readonly low: number;
  readonly high: number;
  witness?: IExactTriangleWitness;
}
