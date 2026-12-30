import { integerSqrt } from "../exact-polynomials/motionKeyFraction/integerSqrt";

/**
 * Resolve an uncertain signed area from the integer coordinates of its corners.
 *
 * One corner contributes atan(p / (n √d)), with p = |xy|, d = n²+x²+y²
 * and x,y in units of 1/n. Opposite coefficients cancel before refinement.
 */
export function resolveProbeBalance(size: number, balance: Int8Array): boolean {
  const half: number = Math.ceil(size / 2);
  const stride: number = half + 1;
  const corners: Map<number, number> = new Map();
  for (let j: number = 0; j < half; ++j)
    for (let i: number = 0; i <= j; ++i) {
      const votes: number = balance[j * half + i]!;
      if (votes === 0) continue;
      add(i, j, votes);
      add(i + 1, j, -votes);
      add(i, j + 1, -votes);
      add(i + 1, j + 1, votes);
    }

  const n: bigint = BigInt(size);
  const terms: IAngle[] = [];
  for (const [index, votes] of corners) {
    if (votes === 0) continue;
    const x: bigint = BigInt(size - 2 * (index % stride));
    const y: bigint = BigInt(size - 2 * Math.floor(index / stride));
    terms.push({ p: x * y, d: n * n + x * x + y * y, votes: BigInt(votes) });
  }
  if (terms.length === 0) return true;

  // Begin with twice the binary64 significand width. A nonzero sum separates
  // as the enclosure shrinks. Test equality once to terminate exact ties.
  let scale: bigint = 1n << 106n;
  let testedEquality: boolean = false;
  for (;;) {
    let sum: bigint = 0n;
    let radius: bigint = 0n;
    for (const { p, d, votes } of terms) {
      const top: bigint = p * p;
      const bottom: bigint = n * n * d;
      let power: bigint = integerSqrt((top * scale * scale) / bottom);
      let value: bigint = 0n;
      let odd: bigint = 1n;
      // The squared argument is <= 1/3. Each truncated power is low by
      // < 3/2 units (one discarded fraction plus 1/3 of the previous error).
      // Division costs < 1 more. The omitted alternating tail is < 2 units.
      while (power > 0n) {
        const term: bigint = power / odd;
        value += (odd & 2n) === 0n ? term : -term;
        power = (power * top) / bottom;
        odd += 2n;
      }
      sum += votes * value;
      radius += (votes < 0n ? -votes : votes) * (3n * (odd >> 1n) + 2n);
    }
    if (sum > radius) return false;
    if (sum < -radius) return true;
    if (!testedEquality && 4n * radius < scale) {
      // The absolute angle is now less than half a radian.
      if (groupsHaveOctantAngles(n, terms)) return true;
      testedEquality = true;
    }
    scale *= scale;
  }

  function add(i: number, j: number, votes: number): void {
    if (2 * i === size || 2 * j === size) return;
    // Crossing the centre of an odd grid reverses a corner's sign.
    if (2 * i > size) {
      i = size - i;
      votes = -votes;
    }
    if (2 * j > size) {
      j = size - j;
      votes = -votes;
    }
    const index: number = Math.max(i, j) * stride + Math.min(i, j);
    corners.set(index, (corners.get(index) ?? 0) + votes);
  }
}

interface IAngle {
  readonly p: bigint;
  readonly d: bigint;
  readonly votes: bigint;
}

interface IProduct {
  readonly d: bigint;
  real: bigint;
  imaginary: bigint;
}

/**
 * Decide equality without rounding an angle to zero.
 *
 * Group factors by the square class of -d. In each group the product P lies
 * in Q(√-d) and P/conjugate(P) represents twice the group's angle. At zero
 * total angle the product of these ratios is one. Multiply its conjugates,
 * inverting each according to the sign of one chosen radical. Every other
 * radical has a different sign character, so its factors cancel in pairs.
 * The chosen ratio raised to the field degree (a power of two) is one.
 *
 * An imaginary quadratic field cannot contain a primitive eighth root since
 * that would give the irrational real number √2. Each ratio therefore has
 * order dividing four, so each group angle must be a multiple of π/4.
 * Conversely such groups sum to a multiple of π/4, which can only be zero
 * inside the caller's half-radian enclosure.
 */
function groupsHaveOctantAngles(n: bigint, terms: readonly IAngle[]): boolean {
  const groups: IProduct[] = [];
  for (const { p, d, votes } of terms) {
    let group: IProduct | undefined;
    let root: bigint = d;
    for (const candidate of groups) {
      const product: bigint = d * candidate.d;
      root = integerSqrt(product);
      if (root * root === product) {
        group = candidate;
        break;
      }
    }
    if (group === undefined) {
      group = { d, real: 1n, imaginary: 0n };
      groups.push(group);
      root = d;
    }
    // n √(d D) + p √(-D) has the required argument for group radicand D.
    let a: bigint = n * root;
    let b: bigint = votes < 0n ? -p : p;
    let count: bigint = votes < 0n ? -votes : votes;
    while (count > 0n) {
      if ((count & 1n) !== 0n) {
        const real: bigint = group.real * a - group.d * group.imaginary * b;
        group.imaginary = group.real * b + group.imaginary * a;
        group.real = real;
      }
      count >>= 1n;
      if (count === 0n) break;
      const square: bigint = a * a - group.d * b * b;
      b = 2n * a * b;
      a = square;
    }
  }
  return groups.every(({ real, imaginary, d }: IProduct): boolean =>
    real === 0n || imaginary === 0n || real * real === d * imaginary * imaginary,
  );
}
