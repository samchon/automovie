import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import type { ICubicRoots } from "./ICubicRoots";
import { encloseCubicLevel } from "./encloseCubicLevel";
import {
  type IMotionKeyFraction,
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  multiplyMotionKeyFractions,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "./motionKeyFraction";
import * as solveUnit from "./solveUnitPolynomialRoots";
import { encloseUnitPolynomialRoots as exactSturmOracle } from "./solveUnitPolynomialRoots/encloseUnitPolynomialRoots";

vi.mock("./solveUnitPolynomialRoots", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./solveUnitPolynomialRoots")>();
  return { ...actual, encloseUnitPolynomialRoots: vi.fn(actual.encloseUnitPolynomialRoots) };
});

/** Independent exact BigInt Sturm reference matching the contract of `encloseCubicLevel`. */
function exactReference(
  coefficients: Float64Array,
  seconds: number,
  level: number,
  offset: number = 0,
  order: 0 | 1 = 0,
  bound?: Float64Array,
  measureOrder: 0 | 1 | 2 = 0,
): ICubicRoots {
  const coefficient = (degree: number): IMotionKeyFraction => {
    const power: number = degree + measureOrder;
    let term: IMotionKeyFraction = power <= 3
      ? toMotionKeyFraction(coefficients[offset + power]!)
      : MOTION_KEY_ZERO;
    for (let step: number = 0; step < measureOrder; ++step)
      term = scaleMotionKeyFraction(term, BigInt(power - step));
    return !bound || bound[degree] === 0
      ? term
      : subtractMotionKeyFractions(term, toMotionKeyFraction(bound[degree]!));
  };
  const initial: IMotionKeyFraction = subtractMotionKeyFractions(coefficient(order), toMotionKeyFraction(level));
  if (seconds === 0) {
    const at: number = initial.numerator < 0n ? -1 : initial.numerator > 0n ? 1 : 0;
    return { type: "constant", atStart: at, afterStart: at, atEnd: at, interior: [] };
  }
  const duration: IMotionKeyFraction = toMotionKeyFraction(seconds);
  const polynomial: IMotionKeyFraction[] = [initial];
  let power: IMotionKeyFraction = MOTION_KEY_ONE;
  let type: ICubicRoots["type"] = "constant";
  for (let degree: number = 1 + order; degree <= 3; ++degree) {
    power = multiplyMotionKeyFractions(power, duration);
    const term: IMotionKeyFraction = coefficient(degree);
    if (term.numerator !== 0n) type = degree - order === 1 ? "affine" : "polynomial";
    polynomial.push(multiplyMotionKeyFractions(
      order === 0 ? term : scaleMotionKeyFraction(term, BigInt(degree)),
      power,
    ));
  }
  return { type, ...exactSturmOracle(polynomial, 0, seconds, MOTION_KEY_ZERO, duration) };
}

/** Deterministic LCG in [0, 1) for reproducible polynomial coverage. */
function makeRng(seed: number): () => number {
  let state: number = seed >>> 0;
  return (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

describe("encloseCubicLevel", () => {
  test("matches exact BigInt Sturm bit-for-bit across normal, steep, multiple-root, near-tangent and degenerate cubics", () => {
    const rnd = makeRng(20270102);

    // 1. 200 random realistic cubics spanning 0, 1, 2, 3 roots, orders, measureOrders, offsets and moving bounds.
    for (let i: number = 0; i < 200; ++i) {
      const packed: Float64Array = Float64Array.of(
        99, -88, 77, -66,
        (rnd() - 0.5) * 4,
        (rnd() - 0.5) * 8,
        (rnd() - 0.5) * 12,
        (rnd() - 0.5) * 8,
      );
      const offset: number = (i & 1) === 0 ? 4 : 0;
      const seconds: number = 0.05 + rnd() * 5.0;
      const order: 0 | 1 = (i % 5) === 0 ? 1 : 0;
      const measureOrder: 0 | 1 | 2 = (i % 7) === 0 ? 1 : (i % 11) === 0 ? 2 : 0;
      const bound: Float64Array | undefined = (i % 4) === 0
        ? Float64Array.of((rnd() - 0.5) * 2, (rnd() - 0.5) * 3, (rnd() - 0.5) * 4, (rnd() - 0.5) * 2)
        : undefined;
      const midT: number = seconds * (0.1 + 0.8 * rnd());
      const c0: number = packed[offset]!;
      const c1: number = packed[offset + 1]!;
      const c2: number = packed[offset + 2]!;
      const c3: number = packed[offset + 3]!;
      const level: number = order === 0 && measureOrder === 0
        ? ((c3 * midT + c2) * midT + c1) * midT + c0
        : (rnd() - 0.5) * 4;
      const actual: ICubicRoots = encloseCubicLevel(packed, seconds, level, offset, order, bound, measureOrder);
      const expected: ICubicRoots = exactReference(packed, seconds, level, offset, order, bound, measureOrder);
      assert.deepEqual(actual, expected, `random case #${i}`);
    }

    // 2. Steep, shallow, monotone, exact-root, endpoint-root, near-tangent, multiple-root and degenerate cases.
    const specialCases: readonly (readonly [
      string,
      Float64Array,
      number,
      number,
      number?,
      (0 | 1)?,
      Float64Array?,
      (0 | 1 | 2)?,
    ])[] = [
      // Three exact integer roots (t - 1)(t - 2)(t - 3)
      ["three exact roots", Float64Array.of(-6, 11, -6, 1), 5, 0],
      // Endpoint roots at both 0 and seconds
      ["endpoint roots quadratic", Float64Array.of(0, -1, 1, 0), 1, 0],
      ["endpoint root cubic", Float64Array.of(0, 2, -3, 1), 2, 0],
      ["double root at start", Float64Array.of(0, 0, -1, 1), 1, 0],
      ["double root at end", Float64Array.of(0, 1, -2, 1), 1, 0],
      // Strictly monotone cubics with negative derivative discriminant
      ["monotone positive disc<0", Float64Array.of(-1, 1, 0, 1), 3, 0],
      ["monotone negative disc<0", Float64Array.of(2, -1, -0.5, -1), 3, 0],
      // Steep and tiny slopes
      ["steep cubic", Float64Array.of(-1e8, 3e8, -2e8, 1e8), 2, 1.5e7],
      ["shallow cubic", Float64Array.of(1e-10, -3e-10, 2e-10, -1e-10), 2, -1e-11],
      // Double and near-tangent roots
      ["exact double root", Float64Array.of(1, -2, 1, 0), 2, 0],
      ["near-tangent split 2^-50", Float64Array.of(1, -2, 1, 0), 2, powerOfTwo(-50)],
      ["near-tangent split 2^-80", Float64Array.of(1, -2, 1, 0), 2, powerOfTwo(-80)],
      ["near-tangent split subnormal", Float64Array.of(1, -2, 1, 0), 2, Number.MIN_VALUE],
      ["near-tangent miss subnormal", Float64Array.of(1, -2, 1, 0), 2, -Number.MIN_VALUE],
      ["sub-ulp pair at 1/3", Float64Array.of(1, -6, 9, 0), 2, Number.MIN_VALUE],
      // Triple and near-triple roots
      ["exact triple root", Float64Array.of(-1, 3, -3, 1), 3, 0],
      ["near-triple shifted +", Float64Array.of(-1, 3, -3, 1), 3, powerOfTwo(-90)],
      ["near-triple shifted -", Float64Array.of(-1, 3, -3, 1), 3, -powerOfTwo(-90)],
      // Degenerate constant / affine / zero-duration cases
      ["zero polynomial", Float64Array.of(0, 0, 0, 0), 2, 0],
      ["constant equal level", Float64Array.of(0.5, 0, 0, 0), 2, 0.5],
      ["affine crossing", Float64Array.of(-0.3, 1.7, 0, 0), 1, 0],
      ["affine at start", Float64Array.of(0, 1.7, 0, 0), 1, 0],
      ["affine at end", Float64Array.of(-1.7, 1.7, 0, 0), 1, 0],
      ["zero duration", Float64Array.of(1, -2, 1, 0), 0, 1],
      // Extreme exponents
      ["overflowing squared duration", Float64Array.of(0, -1, powerOfTwo(-1000), 0), powerOfTwo(600), -powerOfTwo(599)],
      // Exact rate-coefficient cancellation with bound
      [
        "exact physical rate cancellation",
        Float64Array.of(0, 0, 0, 1 + Number.EPSILON),
        3,
        0,
        0,
        0,
        Float64Array.of(0, 0, 3 + 4 * Number.EPSILON, 0),
        1,
      ],
      [
        "exact bound subtraction leaving double-root split",
        Float64Array.of(1, -1, 1, 0),
        3,
        0,
        0,
        0,
        Float64Array.of(Number.MIN_VALUE, 1, 0, 0),
        0,
      ],
    ];

    for (const [label, coeffs, seconds, level, offset, order, bound, measureOrder] of specialCases) {
      const actual: ICubicRoots = encloseCubicLevel(coeffs, seconds, level, offset, order, bound, measureOrder);
      const expected: ICubicRoots = exactReference(coeffs, seconds, level, offset, order, bound, measureOrder);
      assert.deepEqual(actual, expected, label);
    }
  });

  test("work-count guard: zero BigInt Sturm fallbacks on well-separated roots", () => {
    const sturmSpy = vi.mocked(solveUnit.encloseUnitPolynomialRoots);
    const rnd = makeRng(9589);
    const cases: {
      readonly coeffs: Float64Array;
      readonly seconds: number;
      readonly level: number;
      readonly offset: number;
      readonly order: 0 | 1;
      readonly bound?: Float64Array;
      readonly measureOrder: 0 | 1 | 2;
    }[] = [
      // Crafted 3-root well-separated cubics: (t - r1)(t - r2)(t - r3)
      { coeffs: Float64Array.of(-6, 11, -6, 1), seconds: 5, level: 0, offset: 0, order: 0, measureOrder: 0 },
      { coeffs: Float64Array.of(-0.048, 0.44, -1.2, 1), seconds: 1, level: 0, offset: 0, order: 0, measureOrder: 0 },
      // Stationary point queries (order = 1)
      { coeffs: Float64Array.of(-6, 11, -6, 1), seconds: 5, level: 0, offset: 0, order: 1, measureOrder: 0 },
      // Endpoint roots
      { coeffs: Float64Array.of(0, -1, 1, 0), seconds: 1, level: 0, offset: 0, order: 0, measureOrder: 0 },
      // Rate crossing (measureOrder = 1) and moving bound
      {
        coeffs: Float64Array.of(0.5, -1.2, 2.4, -0.8),
        seconds: 2,
        level: 0.1,
        offset: 0,
        order: 0,
        bound: Float64Array.of(0.2, 0.3, -0.1, 0),
        measureOrder: 1,
      },
    ];

    // Add 145 well-separated cubics built from separated roots r1 < r2 < r3 in (0.05, 0.95).
    for (let i: number = 0; i < 145; ++i) {
      const r1: number = 0.05 + rnd() * 0.2;
      const r2: number = r1 + 0.15 + rnd() * 0.2;
      const r3: number = r2 + 0.15 + rnd() * 0.2;
      const scale: number = (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 5);
      // scale * (t - r1)(t - r2)(t - r3)
      const c3: number = scale;
      const c2: number = -scale * (r1 + r2 + r3);
      const c1: number = scale * (r1 * r2 + r2 * r3 + r3 * r1);
      const c0: number = -scale * r1 * r2 * r3;
      const shift: number = (rnd() - 0.5) * 2;
      cases.push({
        coeffs: Float64Array.of(c0 + shift, c1, c2, c3),
        seconds: 1,
        level: shift,
        offset: 0,
        order: 0,
        measureOrder: 0,
      });
    }

    sturmSpy.mockClear();
    let totalRoots: number = 0;
    for (const item of cases) {
      const actual: ICubicRoots = encloseCubicLevel(
        item.coeffs, item.seconds, item.level, item.offset, item.order, item.bound, item.measureOrder,
      );
      const expected: ICubicRoots = exactReference(
        item.coeffs, item.seconds, item.level, item.offset, item.order, item.bound, item.measureOrder,
      );
      assert.deepEqual(actual, expected);
      totalRoots += actual.interior.length;
    }
    assert.ok(totalRoots >= 400, `expected >400 well-separated roots, got ${totalRoots}`);
    assert.equal(sturmSpy.mock.calls.length, 0);
  });

  test("triggers exact BigInt Sturm fallback cleanly on near-tangent, double, triple and extreme-exponent roots", () => {
    const sturmSpy = vi.mocked(solveUnit.encloseUnitPolynomialRoots);
    const fallbackCases: readonly (readonly [string, Float64Array, number, number])[] = [
      ["double tangent root", Float64Array.of(1, -2, 1, 0), 2, 0],
      ["near-tangent subnormal split", Float64Array.of(1, -2, 1, 0), 2, Number.MIN_VALUE],
      ["sub-ulp pair at 1/3", Float64Array.of(1, -6, 9, 0), 2, Number.MIN_VALUE],
      ["triple root", Float64Array.of(-1, 3, -3, 1), 3, 0],
      ["overflowing squared duration", Float64Array.of(0, -1, powerOfTwo(-1000), 0), powerOfTwo(600), -powerOfTwo(599)],
    ];

    sturmSpy.mockClear();
    for (const [label, coeffs, seconds, level] of fallbackCases) {
      const actual: ICubicRoots = encloseCubicLevel(coeffs, seconds, level);
      const expected: ICubicRoots = exactReference(coeffs, seconds, level);
      assert.deepEqual(actual, expected, label);
    }
    assert.equal(sturmSpy.mock.calls.length, fallbackCases.length);
  });
});
