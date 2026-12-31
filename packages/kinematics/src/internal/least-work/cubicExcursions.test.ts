import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cubicExcursions } from "./cubicExcursions";
import { keepsCubicLevel } from "./keepsCubicLevel";

function countTypedReads(raw: Float64Array): {
  readonly array: Float64Array;
  readonly reads: () => number;
  readonly reset: () => void;
} {
  let count: number = 0;
  const array: Float64Array = new Proxy(raw, {
    get(target, key) {
      if (typeof key === "string" && /^[0-9]+$/.test(key)) ++count;
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  return {
    array,
    reads: () => count,
    reset: () => {
      count = 0;
    },
  };
}

describe("keepsCubicLevel closed Bernstein hull and endpoint fast paths", (): void => {
  test("decides strictly safe and endpoint-violating cubics in 4 reads without BigInt isolation", (): void => {
    // Strictly inside [0, 2]: p(u) = 1 + 0.1*u - 0.05*u^2 + 0.01*u^3 on [0, 1].
    const safe = countTypedReads(Float64Array.of(1, 0.1, -0.05, 0.01));
    assert.equal(keepsCubicLevel(safe.array, 1, 0, "least"), true);
    assert.ok(safe.reads() <= 4, `expected <= 4 reads for strictly safe lower bound, got ${safe.reads()}`);
    safe.reset();
    assert.equal(keepsCubicLevel(safe.array, 1, 2, "most"), true);
    assert.ok(safe.reads() <= 4, `expected <= 4 reads for strictly safe upper bound, got ${safe.reads()}`);

    // Constant cubic at exact equality: p(u) = 0 on [0, 1].
    const constant = countTypedReads(Float64Array.of(0, 0, 0, 0));
    assert.equal(keepsCubicLevel(constant.array, 1, 0, "least"), true);
    assert.equal(keepsCubicLevel(constant.array, 1, 0, "most"), true);
    assert.equal(keepsCubicLevel(constant.array, 1, 1e-12, "least"), false);
    assert.ok(constant.reads() <= 12, `expected <= 12 reads across 3 constant checks, got ${constant.reads()}`);

    // Positive control: tangent parabola (1 - u)^2 touching 0 at u = 1 still falls through to exact isolation.
    const tangent = countTypedReads(Float64Array.of(1, -2, 1, 0));
    assert.equal(keepsCubicLevel(tangent.array, 2, 0, "least"), true);
    assert.equal(keepsCubicLevel(tangent.array, 2, 1 / (4_294_967_296 * 4_294_967_296), "least"), false);
    assert.ok(tangent.reads() > 8, `expected exact fallback to inspect tangent parabola, got ${tangent.reads()}`);
  });
});

test.each([4, 8])("a zero reference needs no root search for %i flat pieces on either side", (size) => {
  for (const order of [0, 1] as const) {
    let reads = 0;
    const found = Array.from({ length: 2 * size + 1 }, (_, i) => {
      const value = i < size || i === 2 * size ? 0 : 2;
      const slope = i === 2 * size ? 2 : 0;
      const diff = Float64Array.of(value, slope, 0, 0);
      const curve = countTypedReads(order ? Float64Array.of(7, value, slope / 2, 0) : diff.slice());
      const bound = countTypedReads(new Float64Array(4));
      const rows = cubicExcursions(diff, i, 1, -1, 1, undefined, {
        curve: curve.array, bound: bound.array, order,
      });
      if (i < 2 * size) reads += curve.reads() + bound.reads();
      return rows.map(({ interval, worst, value }) => [interval.start, interval.end, worst, value]);
    });
    assert.deepEqual(found, [
      ...Array.from({ length: size }, () => []),
      ...Array.from({ length: size }, (_, i) => [[size + i, size + i + 1, size + i, 2]]),
      [[2 * size + 0.5, 2 * size + 1, 2 * size + 1, 2]],
    ]);
    // One inspection of each operand proves a constant difference here.
    assert.ok(reads <= 8 * 2 * size, String(reads));
  }
});

describe("cubicExcursions Bernstein hull and linear-bound turn guards", (): void => {
  test("skips exact isolation on strictly safe cubics and skips turn isolation on constant original.bound", (): void => {
    // Strictly inside [-1, 1]: p(u) = 0.2*u + 0.1*u^2 - 0.05*u^3 on [0, 1].
    const safe = countTypedReads(Float64Array.of(0, 0.2, 0.1, -0.05));
    const safeWhole = { least: 0, greatest: 0.25, leastAt: 0, greatestAt: 1 };
    assert.deepEqual(cubicExcursions(safe.array, 0, 1, -1, 1, safeWhole), []);
    assert.ok(safe.reads() <= 8, `expected <= 8 reads for strictly safe cubic, got ${safe.reads()}`);

    // Violating linear cubic with constant original.bound = [0, 0, 0, 0]: must NOT isolate turns.
    const linCurve = Float64Array.of(2, 1, 0, 0);
    const constBound = countTypedReads(Float64Array.of(0, 0, 0, 0));
    const linWhole = { least: 2, greatest: 3, leastAt: 0, greatestAt: 1 };
    const found = cubicExcursions(linCurve, 0, 1, -Infinity, 1, linWhole, {
      curve: linCurve,
      order: 0,
      bound: constBound.array,
    });
    assert.equal(found.length, 1);
    assert.equal(found[0]!.worst, 1);
    assert.equal(found[0]!.value, 3);
    // Without turn isolation, original.bound is read once by collect (<= 12 reads vs >= 16 with turns).
    const constReads = constBound.reads();

    // Positive control: quadratic original.bound genuinely needs turn isolation (more bound reads).
    const quadBound = countTypedReads(Float64Array.of(0, 0, -2, 0));
    const quadDiff = Float64Array.of(2, 1, 2, 0);
    const quadFound = cubicExcursions(quadDiff, 0, 1, -Infinity, 1, { least: 2, greatest: 5, leastAt: 0, greatestAt: 1 }, {
      curve: linCurve,
      order: 0,
      bound: quadBound.array,
    });
    assert.equal(quadFound.length, 1);
    assert.ok(
      constReads < quadBound.reads(),
      `expected constant bound (${constReads}) to avoid turn isolation vs quadratic bound (${quadBound.reads()})`,
    );
  });
});
