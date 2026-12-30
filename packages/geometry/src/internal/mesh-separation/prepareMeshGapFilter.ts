import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { upperSum } from "../shape-separation/upperSum";
import type { IMeshGapWitness } from "./IMeshGapWitness";
import { measureTrianglePairGap } from "./measureTrianglePairGap";

// Leave room to square both the support gap and the trial direction.
const MAX_COORDINATE: number = powerOfTwo(240);

/**
 * Discard a pair only when a separating direction proves it cannot win.
 * The packed closest-feature solve suggests the direction. The support
 * comparison uses all six original corners, even if that solve chose
 * the wrong feature. A tie still goes to the exact comparison.
 *
 * @reference [Gilbert, Johnson and Keerthi](https://doi.org/10.1109/56.2083) support-plane distance bound
 */
export function prepareMeshGapFilter(
  scratch?: Float64Array,
  witness?: IMeshGapWitness,
): (
  a: Float64Array, b: Float64Array, square: number,
  gap: number | undefined, offsetA: number, offsetB: number,
) => boolean {
  return (a, b, square, gap, offsetA, offsetB) => {
    if (gap !== undefined) {
      const reach: number = upperSum(upperSum(gap, offsetA), offsetB);
      if (reach < 0) return true;
      square = reach * reach;
    }
    if (square === Infinity) return false;
    let size: number = 0;
    for (let i: number = 0; i < 9; ++i)
      size = Math.max(size, Math.abs(a[i]!), Math.abs(b[i]!));
    if (size > MAX_COORDINATE) return false;
    scratch ??= new Float64Array(3);
    witness ??= { kind: 0, i: 0, j: 0, k: 0, l: 0, s0: 0, s1: 0, s2: 0 };
    if (measureTrianglePairGap(a, b, scratch, witness) === 0) return false;
    const x: number = component(a, b, witness, 0);
    const y: number = component(a, b, witness, 1);
    const z: number = component(a, b, witness, 2);
    const scale: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
    if (scale === 0) return false;
    const u: number = x / scale, v: number = y / scale, w: number = z / scale;
    // Each coordinate of this represented direction has magnitude at
    // most one. Three products and two additions per corner, then one
    // subtraction, cost less than 64 eps * size including subnormal steps.
    const lower: number = -support(a, u, v, w) - support(b, -u, -v, -w) -
      (64 * Number.EPSILON * size + 64 * Number.MIN_VALUE);
    if (lower <= 0) return false;
    // One direction coordinate has magnitude one. Cover rounding of
    // the squared reach, norm, product and squared lower bound together.
    const norm: number = u * u + v * v + w * w;
    return lower * lower > square * norm * (1 + 16 * Number.EPSILON) + 16 * Number.MIN_VALUE;
  };
}

function component(
  a: Float64Array, b: Float64Array, feature: IMeshGapWitness, axis: number,
): number {
  const { kind, i, j, k, l, s0, s1, s2 } = feature;
  if (kind === 0)
    return (b[k + axis]! - a[i + axis]!) +
      s1 * (b[l + axis]! - b[k + axis]!) - s0 * (a[j + axis]! - a[i + axis]!);
  const face: Float64Array = kind === 1 ? b : a;
  const corner: number = (kind === 1 ? a : b)[i + axis]!;
  const delta: number = s0 * (face[axis]! - corner) +
    s1 * (face[3 + axis]! - corner) + s2 * (face[6 + axis]! - corner);
  return kind === 1 ? delta : -delta;
}

function support(a: Float64Array, x: number, y: number, z: number): number {
  return Math.max(
    a[0]! * x + a[1]! * y + a[2]! * z,
    a[3]! * x + a[4]! * y + a[5]! * z,
    a[6]! * x + a[7]! * y + a[8]! * z,
  );
}
