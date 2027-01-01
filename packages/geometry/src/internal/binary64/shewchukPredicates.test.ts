import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { adjacentFloat64 } from "./binary64Operations/adjacentFloat64";
import { powerOfTwo } from "./binary64Operations/powerOfTwo";
import { binary64SumProductsSign } from "./binary64SumProductsSign";
import { incircle } from "./incircle";
import { insphere } from "./insphere";
import { orient2d } from "./orient2d";
import { orient3d } from "./orient3d";

function signOf(x: number): -1 | 0 | 1 {
  return x < 0 ? -1 : x > 0 ? 1 : 0;
}

/** Exact BigInt sign of `orient2d(a, b, c) = det([a - c, b - c])`. */
function exactOrient2dSign(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
): -1 | 0 | 1 {
  // (ax - cx)(by - cy) - (ay - cy)(bx - cx)
  return binary64SumProductsSign([
    [ax, by],
    [-ax, cy],
    [-cx, by],
    [cx, cy],
    [-ay, bx],
    [ay, cx],
    [cy, bx],
    [-cy, cx],
  ])!;
}

/** Exact BigInt sign of `orient3d(a, b, c, d) = det([a - d, b - d, c - d])`. */
function exactOrient3dSign(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
  dx: number,
  dy: number,
  dz: number,
): -1 | 0 | 1 {
  // Expand 4x4 determinant of [[a, 1], [b, 1], [c, 1], [d, 1]] with sign
  // matching det([a - d, b - d, c - d]):
  const pts: readonly (readonly [number, number, number])[] = [
    [ax, ay, az],
    [bx, by, bz],
    [cx, cy, cz],
    [dx, dy, dz],
  ];
  const terms: number[][] = [];
  const perms: readonly (readonly [number, number, number, number, number])[] = [
    [0, 1, 2, 3, 1],
    [0, 1, 3, 2, -1],
    [0, 2, 1, 3, -1],
    [0, 2, 3, 1, 1],
    [0, 3, 1, 2, 1],
    [0, 3, 2, 1, -1],
    [1, 0, 2, 3, -1],
    [1, 0, 3, 2, 1],
    [1, 2, 0, 3, 1],
    [1, 2, 3, 0, -1],
    [1, 3, 0, 2, -1],
    [1, 3, 2, 0, 1],
    [2, 0, 1, 3, 1],
    [2, 0, 3, 1, -1],
    [2, 1, 0, 3, -1],
    [2, 1, 3, 0, 1],
    [2, 3, 0, 1, 1],
    [2, 3, 1, 0, -1],
    [3, 0, 1, 2, -1],
    [3, 0, 2, 1, 1],
    [3, 1, 0, 2, 1],
    [3, 1, 2, 0, -1],
    [3, 2, 0, 1, -1],
    [3, 2, 1, 0, 1],
  ];
  for (const [r0, r1, r2, _r3, sgn] of perms) {
    terms.push([sgn, pts[r0]![0], pts[r1]![1], pts[r2]![2]]);
  }
  return binary64SumProductsSign(terms)!;
}

/** Exact BigInt sign of `incircle(a, b, c, d)`. */
function exactIncircleSign(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
): -1 | 0 | 1 {
  const pts: readonly (readonly [number, number])[] = [
    [ax, ay],
    [bx, by],
    [cx, cy],
    [dx, dy],
  ];
  const terms: number[][] = [];
  const perms: readonly (readonly [number, number, number, number, number])[] = [
    [0, 1, 2, 3, 1],
    [0, 1, 3, 2, -1],
    [0, 2, 1, 3, -1],
    [0, 2, 3, 1, 1],
    [0, 3, 1, 2, 1],
    [0, 3, 2, 1, -1],
    [1, 0, 2, 3, -1],
    [1, 0, 3, 2, 1],
    [1, 2, 0, 3, 1],
    [1, 2, 3, 0, -1],
    [1, 3, 0, 2, -1],
    [1, 3, 2, 0, 1],
    [2, 0, 1, 3, 1],
    [2, 0, 3, 1, -1],
    [2, 1, 0, 3, -1],
    [2, 1, 3, 0, 1],
    [2, 3, 0, 1, 1],
    [2, 3, 1, 0, -1],
    [3, 0, 1, 2, -1],
    [3, 0, 2, 1, 1],
    [3, 1, 0, 2, 1],
    [3, 1, 2, 0, -1],
    [3, 2, 0, 1, -1],
    [3, 2, 1, 0, 1],
  ];
  for (const [r0, r1, r2, _r3, sgn] of perms) {
    const px: number = pts[r2]![0];
    const py: number = pts[r2]![1];
    terms.push([sgn, pts[r0]![0], pts[r1]![1], px, px]);
    terms.push([sgn, pts[r0]![0], pts[r1]![1], py, py]);
  }
  return binary64SumProductsSign(terms)!;
}

/** Exact BigInt sign of Shewchuk `insphere(a, b, c, d, e)`. */
function exactInsphereSign(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
  dx: number,
  dy: number,
  dz: number,
  ex: number,
  ey: number,
  ez: number,
): -1 | 0 | 1 {
  // 5x5 determinant of [[a, |a|^2, 1], ..., [e, |e|^2, 1]].
  // Note: row 4 is e, and standard Shewchuk insphere expands
  // det([[a-e, |a-e|^2], [b-e, |b-e|^2], [c-e, |c-e|^2], [d-e, |d-e|^2]])
  // which equals +det([[a, |a|^2, 1], ..., [e, |e|^2, 1]]).
  const pts: readonly (readonly [number, number, number])[] = [
    [ax, ay, az],
    [bx, by, bz],
    [cx, cy, cz],
    [dx, dy, dz],
    [ex, ey, ez],
  ];
  const terms: number[][] = [];
  const used: boolean[] = [false, false, false, false, false];
  const perm: number[] = [0, 0, 0, 0, 0];
  function visit(depth: number, parity: number): void {
    if (depth === 5) {
      const [r0, r1, r2, r3] = perm as [number, number, number, number, number];
      const x3: number = pts[r3]![0];
      const y3: number = pts[r3]![1];
      const z3: number = pts[r3]![2];
      const sgn: number = parity;
      terms.push([sgn, pts[r0]![0], pts[r1]![1], pts[r2]![2], x3, x3]);
      terms.push([sgn, pts[r0]![0], pts[r1]![1], pts[r2]![2], y3, y3]);
      terms.push([sgn, pts[r0]![0], pts[r1]![1], pts[r2]![2], z3, z3]);
      return;
    }
    let inversions: number = 0;
    for (let i: number = 0; i < 5; ++i) {
      if (used[i]) continue;
      used[i] = true;
      perm[depth] = i;
      visit(depth + 1, (inversions & 1) === 0 ? parity : -parity);
      used[i] = false;
      ++inversions;
    }
  }
  visit(0, 1);
  return binary64SumProductsSign(terms)!;
}

/** How many arrays and big integers a calculation makes, and its result. */
function countExpansions(run: () => number): { readonly value: number; readonly arrays: number; readonly integers: number } {
  const { Float64Array: array, BigInt: integer } = globalThis;
  let arrays: number = 0;
  let integers: number = 0;
  globalThis.Float64Array = new Proxy(array, {
    construct(target, args): object {
      ++arrays;
      return Reflect.construct(target, args) as object;
    },
  });
  globalThis.BigInt = new Proxy(integer, {
    apply(target, self, args): unknown {
      ++integers;
      return Reflect.apply(target, self, args);
    },
  });
  try {
    const value: number = run();
    return { value, arrays, integers };
  } finally {
    globalThis.Float64Array = array;
    globalThis.BigInt = integer;
  }
}

describe("Shewchuk adaptive-precision predicates", (): void => {
  /**
   * 1. Terms that are zero because factors are zero settle the sign without an expansion.
   * 2. A zero that only the expansion proves takes arrays, and no big integer.
   * 3. A product that underflows to zero is no zero term.
   */
  test("settles a determinant of zero terms without expanding it", (): void => {
    const still = { value: 0, arrays: 0, integers: 0 };
    for (const [name, run] of [
      ["four points at one height", () => orient3d(0.1, 0.2, 0.3, 1.1, 0.7, 0.3, 0.4, 1.9, 0.3, 0.6, 0.8, 0.3)],
      ["a point at a corner", () => orient3d(0.1, 0.2, 0.3, 1.1, 0.7, 0.5, 0.4, 1.9, 0.7, 1.1, 0.7, 0.5)],
      ["five points at one height", () => insphere(0.1, 0.2, 0.3, 1.1, 0.7, 0.3, 0.4, 1.9, 0.3, 0.6, 0.8, 0.3, 0.9, 0.1, 0.3)],
      ["a point at a corner of a tetrahedron", () => insphere(0.1, 0.2, 0.3, 1.1, 0.7, 0.5, 0.4, 1.9, 0.7, 0.6, 0.8, 0.9, 1.1, 0.7, 0.5)],
      ["four points on one level", () => incircle(0.1, 0.3, 1.1, 0.3, 0.4, 0.3, 0.6, 0.3)],
      ["a point at a corner of a triangle", () => incircle(0.1, 0.2, 1.1, 0.7, 0.4, 1.9, 0.4, 1.9)],
      ["three points on one level", () => orient2d(0.1, 0.3, 1.1, 0.3, 0.4, 0.3)],
      ["two equal points", () => orient2d(0.1, 0.2, 1.1, 0.7, 0.1, 0.2)],
    ] as const)
      assert.deepEqual(countExpansions(run), still, name);

    for (const [name, run] of [
      ["a leaning plane", () => orient3d(0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 2)],
      ["a sphere", () => insphere(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1)],
      ["a circle with the spare in use", () => {
        const circle = () => incircle(0.25, 0.25, 1.25, 0.25, 1.25, 1.25, 0.25, 1.25);
        // While the outer expansion clears its buffer, a nested circle must
        // allocate its own, even if an earlier test already warmed the pool.
        const fill = Float64Array.prototype.fill;
        const prior = Object.getOwnPropertyDescriptor(Float64Array.prototype, "fill");
        const samples: ReturnType<typeof countExpansions>[] = [];
        let inside = false;
        try {
          Float64Array.prototype.fill = function (value, start, end) {
            if (!inside) {
              inside = true;
              samples.push(countExpansions(circle));
            }
            return fill.call(this, value, start, end);
          };
          assert.equal(circle(), 0);
        } finally {
          if (prior) Object.defineProperty(Float64Array.prototype, "fill", prior);
          else Reflect.deleteProperty(Float64Array.prototype, "fill");
        }
        const [nested] = samples;
        assert.ok(nested && nested.arrays > 0);
        assert.deepEqual([nested.value, nested.integers], [0, 0]);
        assert.deepEqual(countExpansions(circle), still);
        return nested.value;
      }],
      ["a leaning line", () => orient2d(0.5, 0.5, 12, 12, 24, 24)],
    ] as const) {
      const { value, arrays, integers } = countExpansions(run);
      assert.deepEqual([value, integers], [0, 0], name);
      assert.ok(arrays > 0, name);
    }

    const small: number = powerOfTwo(-600);
    assert.equal(signOf(orient2d(0, 0, small, 0, 0, small)), 1);
    assert.equal(signOf(orient3d(0, 0, 0, small, 0, 0, 0, small, 0, 0, 0, small)), -1);
    // The exact determinant is a multiple of the least difference, 2^-452.
    const { value, integers } = countExpansions(() =>
      orient2d(0, 0, powerOfTwo(-400), powerOfTwo(-400), powerOfTwo(-399), adjacentFloat64(powerOfTwo(-399), true)));
    assert.deepEqual([value > 0, integers], [true, 0]);
  });

  test("orient2d matches exact sign on normal, collinear and 2^-52-perturbed inputs", (): void => {
    assert.ok(orient2d(0, 0, 1, 0, 0, 1) > 0);
    assert.ok(orient2d(0, 0, 0, 1, 1, 0) < 0);
    assert.equal(orient2d(0, 0, 1, 1, 2, 2), 0);

    const eps: number = Number.EPSILON;
    // Near-collinear adversarial cluster exercising Stage B, C and D.
    const base: readonly number[] = [0.1, 0.3, 0.7, 1 + eps, 1 + 2 * eps];
    for (const shift of [-2 * eps, -eps, 0, eps, 2 * eps]) {
      const ax: number = 0.5;
      const ay: number = 0.5;
      const bx: number = 12;
      const by: number = 12;
      const cx: number = 24 + shift;
      const cy: number = 24;
      assert.equal(
        signOf(orient2d(ax, ay, bx, by, cx, cy)),
        exactOrient2dSign(ax, ay, bx, by, cx, cy),
      );
    }
    for (const s of base) {
      const ax: number = s;
      const ay: number = s + eps;
      const bx: number = s + 1e-8;
      const by: number = s + 1e-8 + 2 * eps;
      const cx: number = s + 2e-8;
      const cy: number = s + 2e-8 + 3 * eps;
      assert.equal(
        signOf(orient2d(ax, ay, bx, by, cx, cy)),
        exactOrient2dSign(ax, ay, bx, by, cx, cy),
      );
    }

    // Extreme binary64 exponents (underflow s = 2^-600, overflow s = 2^+600) and signed zeros.
    for (const s of [2 ** -600, 2 ** 600, Number.MIN_VALUE * 4]) {
      assert.equal(signOf(orient2d(0, 0, s, 0, 0, s)), 1, `ccw at ${s}`);
      assert.equal(signOf(orient2d(0, 0, 0, s, s, 0)), -1, `cw at ${s}`);
      assert.equal(signOf(orient2d(-0, -0, s, -0, -0, s)), 1, `signed zero at ${s}`);
      assert.equal(orient2d(0, 0, s, s, 2 * s, 2 * s), 0, `collinear at ${s}`);
    }
  });

  test("orient3d matches exact sign on normal, coplanar and 2^-52-perturbed inputs", (): void => {
    // (0,0,0), (1,0,0), (0,1,0), (0,0,1): d is above plane -> orient3d < 0.
    assert.ok(orient3d(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1) < 0);
    assert.ok(orient3d(1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1) > 0);
    assert.equal(orient3d(0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0), 0);

    const eps: number = Number.EPSILON;
    for (const dz of [-4 * eps, -eps, 0, eps, 4 * eps]) {
      const ax: number = 0.1;
      const ay: number = 0.2;
      const az: number = 0.3;
      const bx: number = 1.1;
      const by: number = 0.2;
      const bz: number = 0.3 + eps;
      const cx: number = 0.1;
      const cy: number = 1.2;
      const cz: number = 0.3 - eps;
      const dx: number = 1.1;
      const dy: number = 1.2;
      const dzz: number = 0.3 + dz;
      assert.equal(
        signOf(orient3d(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dzz)),
        exactOrient3dSign(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dzz),
      );
    }
  });

  test("incircle matches exact sign on normal, cocircular and 2^-52-perturbed inputs", (): void => {
    // CCW unit circle (1,0), (0,1), (-1,0): origin inside (> 0), (0,-1) on (0), (0,-2) outside (< 0).
    assert.ok(incircle(1, 0, 0, 1, -1, 0, 0, 0) > 0);
    assert.equal(incircle(1, 0, 0, 1, -1, 0, 0, -1), 0);
    assert.ok(incircle(1, 0, 0, 1, -1, 0, 0, -2) < 0);

    const eps: number = Number.EPSILON;
    // Near-cocircular perturbation forcing exact expansion stages.
    for (const delta of [-4 * eps, -eps, 0, eps, 4 * eps]) {
      const ax: number = 0.3;
      const ay: number = 0.3;
      const bx: number = 1.3;
      const by: number = 0.3;
      const cx: number = 1.3;
      const cy: number = 1.3;
      const dx: number = 0.3 + delta;
      const dy: number = 1.3 - delta;
      assert.equal(
        signOf(incircle(ax, ay, bx, by, cx, cy, dx, dy)),
        exactIncircleSign(ax, ay, bx, by, cx, cy, dx, dy),
      );
    }
  });

  test("insphere matches exact sign on normal, inverted, cospherical and 2^-52-perturbed inputs", (): void => {
    // Positive right-hand volume tet (orient3d < 0): inside => insphere < 0.
    assert.ok(insphere(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0.5, 0.5, 0.5) < 0);
    assert.equal(insphere(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1), 0);
    assert.ok(insphere(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 2, 0, 0) > 0);

    // Inverted tet (orient3d > 0): inside => insphere > 0.
    assert.ok(insphere(1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0.5, 0.5, 0.5) > 0);
    assert.equal(insphere(1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1), 0);
    assert.ok(insphere(1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 2, 0, 0) < 0);

    // Adversarial near-cospherical points shifted by non-dyadic 0.1 so
    // subtraction tails are nonzero, exercising Stages B, C and insphereExact.
    const eps: number = Number.EPSILON;
    for (const delta of [-4 * eps, -eps, 0, eps, 4 * eps]) {
      const ax: number = 0.1;
      const ay: number = 0.2;
      const az: number = 0.3;
      const bx: number = 1.1;
      const by: number = 0.2;
      const bz: number = 0.3;
      const cx: number = 0.1;
      const cy: number = 1.2;
      const cz: number = 0.3;
      const dx: number = 0.1;
      const dy: number = 0.2;
      const dz: number = 1.3;
      const ex: number = 1.1 + delta;
      const ey: number = 1.2 - delta;
      const ez: number = 1.3 + 2 * delta;
      assert.equal(
        signOf(insphere(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, ex, ey, ez)),
        exactInsphereSign(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, ex, ey, ez),
      );
    }
  });

  test("preserves exact orient3d and insphere signs across mixed and sub-normal exponents", (): void => {
    // Mixed-exponent orient3d counterexample: exact determinant is s - t*s > 0.
    const s600: number = powerOfTwo(-600);
    const t300: number = powerOfTwo(-300);
    const o3d: number = orient3d(s600, 0, 1, 0, s600, 0, t300, 0, powerOfTwo(600), 0, 0, 0);
    assert.ok(o3d > 0 && Number.isFinite(o3d));
    assert.equal(signOf(o3d), 1);

    // Extreme-scale insphere counterexample: s = 2^-250 causes s^5 = 2^-1250 underflow in binary64.
    const s: number = powerOfTwo(-250);
    const quarter: number = s / 4;
    // Positive right-hand tet (orient3d < 0): strictly inside => insphere < 0.
    assert.ok(insphere(0, 0, 0, s, 0, 0, 0, s, 0, 0, 0, s, quarter, quarter, quarter) < 0);
    assert.equal(insphere(0, 0, 0, s, 0, 0, 0, s, 0, 0, 0, s, s, s, s), 0);
    assert.ok(insphere(0, 0, 0, s, 0, 0, 0, s, 0, 0, 0, s, 2 * s, 0, 0) > 0);
    assert.ok(insphere(0, 0, 0, s, 0, 0, 0, s, 0, 0, 0, s, adjacentFloat64(s, false), s, s) < 0);
    assert.ok(insphere(0, 0, 0, s, 0, 0, 0, s, 0, 0, 0, s, adjacentFloat64(s, true), s, s) > 0);
    // Inverted tet (orient3d > 0): strictly inside => insphere > 0.
    assert.ok(insphere(s, 0, 0, 0, 0, 0, 0, s, 0, 0, 0, s, quarter, quarter, quarter) > 0);
    assert.equal(insphere(s, 0, 0, 0, 0, 0, 0, s, 0, 0, 0, s, s, s, s), 0);
    assert.ok(insphere(s, 0, 0, 0, 0, 0, 0, s, 0, 0, 0, s, 2 * s, 0, 0) < 0);
  });

  test("preserves exact incircle sign across extreme and mixed exponents without BigInt on uniform scale", (): void => {
    for (const s of [1e100, 1e-100, powerOfTwo(300), powerOfTwo(-300), Number.MIN_VALUE * 4]) {
      const inside: number = incircle(s, 0, 0, s, -s, 0, 0, 0);
      const on: number = incircle(s, 0, 0, s, -s, 0, 0, -s);
      const outside: number = incircle(s, 0, 0, s, -s, 0, 0, -2 * s);
      assert.ok(inside > 0 && inside !== Infinity, `inside at ${s}: ${inside}`);
      assert.equal(on, 0, `on at ${s}: ${on}`);
      assert.ok(outside < 0 && outside !== -Infinity, `outside at ${s}: ${outside}`);
    }
    // Near-cocircular perturbation at 1e100 and 1e-100.
    for (const s of [1e100, 1e-100]) {
      assert.ok(incircle(s, 0, 0, s, -s, 0, 0, adjacentFloat64(-s, true)) > 0, `just inside at ${s}`);
      assert.ok(incircle(s, 0, 0, s, -s, 0, 0, adjacentFloat64(-s, false)) < 0, `just outside at ${s}`);
    }
    // Mixed-exponent incircle counterexample (huge + tiny coordinates) falls back to exact BigInt.
    const big: number = powerOfTwo(250);
    const tiny: number = powerOfTwo(-250);
    assert.equal(
      signOf(incircle(big, 0, 0, big, -big, 0, tiny, tiny)),
      exactIncircleSign(big, 0, 0, big, -big, 0, tiny, tiny),
    );
    // Uniform extreme scale uses exact power-of-two rescaling with 0 BigInt allocations across all three predicates.
    for (const [name, run] of [
      ["incircle at 1e100", () => incircle(1e100, 0, 0, 1e100, -1e100, 0, 0, 0)],
      ["incircle at 1e-100", () => incircle(1e-100, 0, 0, 1e-100, -1e-100, 0, 0, 0)],
      ["orient3d at 2^-600", () => orient3d(0, 0, 0, powerOfTwo(-600), 0, 0, 0, powerOfTwo(-600), 0, 0, 0, powerOfTwo(-600))],
      ["insphere at 2^-250", () => insphere(0, 0, 0, powerOfTwo(-250), 0, 0, 0, powerOfTwo(-250), 0, 0, 0, powerOfTwo(-250), powerOfTwo(-252), powerOfTwo(-252), powerOfTwo(-252))],
    ] as const) {
      const counted = countExpansions(run);
      assert.equal(counted.integers, 0, `${name}: integers=${counted.integers}`);
      assert.ok(counted.value !== 0, `${name}: value=${counted.value}`);
    }
  });
});
