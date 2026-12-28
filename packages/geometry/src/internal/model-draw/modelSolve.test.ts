import type { IAutoMovieModelDraw, IAutoMovieModelSolve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { drawModel } from "./drawModel";

/** One open plain number that a law finds. */
function solve(law: Omit<IAutoMovieModelSolve, "type">): ReturnType<typeof drawModel> {
  return drawModel({ family: "number", units: { x: "" }, laws: { x: { type: "solve", ...law } } });
}

const X = { dimension: "x" } as const;

test("a hull takes the breadth at which its section has the measured length once round", (): void => {
  // A round bottom, two upright sides and a flat deck. At a half breadth of 1 the bottom
  // is a half circle, so the whole is pi + 2 * 0.5 + 2.
  const input: IAutoMovieModelDraw = {
    family: "hull", units: { half: "m", depth: "m", side: "m", round: "m" },
    fixed: { depth: 1, side: 0.5, round: Math.PI + 3 },
    limits: { half: { minimum: 0, maximum: "round", unit: "m", source: "A section is wider than nothing." } },
    laws: { half: {
      type: "solve",
      measure: { outline: [
        { center: { x: 0, y: 0 }, radii: { x: { dimension: "half" }, y: { dimension: "depth" } }, from: 180, to: 360 },
        { x: { dimension: "half" }, y: { dimension: "side" } },
        { x: { operator: "*", left: -1, right: { dimension: "half" } }, y: { dimension: "side" } },
      ] },
      value: { dimension: "round" },
    } },
  };
  const result = drawModel(input);
  assert.ok(result.success);
  assert.ok(Math.abs(result.value.dimensions.half! - 1) <= 1e-9);

  // Without breadth the bottom goes down and up again and the sides stay: 2 * 1 + 2 * 0.5.
  const short = drawModel({ ...input, fixed: { ...input.fixed, round: 2.5 } });
  assert.ok(!short.success);
  assert.deepEqual(short.errors.map(({ segments }) => segments), [["laws", "half"]]);
  assert.equal(short.value?.dimensions.half, 0);
  assert.match(short.errors[0]!.reason, /gives the measure 2\.5; the nearest gives/);
});

test("the least of several solutions is taken", (): void => {
  const result = solve({
    measure: { operator: "*", left: X, right: { operator: "-", left: 3, right: X } }, value: 2, minimum: 0, maximum: 3,
  });
  assert.ok(result.success);
  assert.ok(Math.abs(result.value.dimensions.x! - 1) <= 1e-12);
});

test("a value beyond the measure gives the size that comes nearest, with a finding", (): void => {
  // x (3 - x) is at most 2.25, at 1.5.
  const top = solve({
    measure: { operator: "*", left: X, right: { operator: "-", left: 3, right: X } }, value: 4, minimum: 0, maximum: 2.9,
  });
  assert.ok(!top.success);
  assert.deepEqual(top.errors.map(({ segments }) => segments), [["laws", "x"]]);
  assert.ok(Math.abs(top.value!.dimensions.x! - 1.5) <= 1e-6);

  // The sign changes at 1 where the measure has no value, which solves nothing.
  const jump = solve({
    measure: { operator: "/", left: 1, right: { operator: "-", left: X, right: 1 } }, value: 0, minimum: 0, maximum: 2.1,
  });
  assert.ok(!jump.success);
  assert.equal(jump.value?.dimensions.x, 2.1);
});

test("a law without a bracket, in another unit or about itself gives no size", (): void => {
  for (const law of [
    { measure: X, value: 1 },
    { measure: X, value: 1, minimum: 2, maximum: 0 },
    { measure: X, value: X, minimum: 0, maximum: 2 },
    { measure: { outline: [{ x: X, y: 0 }, { x: 0, y: 0 }] }, value: 1, minimum: 0, maximum: 2 },
  ]) {
    const result = solve(law);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ segments }) => segments), [["laws", "x"]]);
    assert.equal(result.value?.dimensions.x, undefined);
  }
});

test("a wide opposite-sign bracket solves without overflowing and a fixed bound evaluates once", (): void => {
  const wide = solve({ measure: X, value: 0, minimum: -1e308, maximum: 1e308 });
  assert.ok(wide.success);
  assert.equal(wide.value.dimensions.x, 0);
  // Fixed bound (low === high) measures once instead of 17 times.
  let reads: number = 0;
  const counted = {
    get dimension(): string {
      ++reads;
      return "x";
    },
  };
  const fixed = solve({ measure: counted, value: 2, minimum: 2, maximum: 2 });
  assert.ok(fixed.success);
  assert.equal(fixed.value.dimensions.x, 2);
  assert.equal(reads, 1);
});

test("modelSolve solves affine laws in closed form and caches invariant dimension reads", (): void => {
  let affineReads: number = 0;
  const affineX = {
    get dimension(): string {
      ++affineReads;
      return "x";
    },
  };
  const linear = solve({
    measure: { operator: "+", left: { operator: "*", left: 3, right: affineX }, right: 5 },
    value: 11,
    minimum: 0,
    maximum: 10,
  });
  assert.ok(linear.success);
  assert.ok(Math.abs(linear.value.dimensions.x! - 2) <= 1e-12);
  // Old 17-station scan + Brent root search evaluated affineX >= 20 times;
  // closed-form affine solve evaluates <= 4 times.
  assert.ok(affineReads <= 4, `expected <= 4 affine reads, got ${affineReads}`);

  // Non-affine law caches invariant dimension reads across all station and Brent trials.
  let constReads: number = 0;
  const invariantC = {
    get dimension(): string {
      ++constReads;
      return "c";
    },
  };
  const quad = drawModel({
    family: "quad",
    units: { x: "", c: "" },
    fixed: { c: 1 },
    laws: {
      x: {
        type: "solve",
        measure: {
          operator: "+",
          left: { operator: "*", left: X, right: X },
          right: invariantC,
        },
        value: 5,
        minimum: 0,
        maximum: 4,
      },
    },
  });
  assert.ok(quad.success);
  assert.ok(Math.abs(quad.value.dimensions.x! - 2) <= 1e-9);
  assert.ok(constReads <= 2, `expected <= 2 invariant dimension reads, got ${constReads}`);
});

test("modelSolve solves exact wide-bracket affine laws without loss of precision and rejects infinite targets", (): void => {
  const scale: number = 1 / 1_152_921_504_606_846_976; // 2^-60
  let evalReads: number = 0;
  const countedX = {
    get dimension(): string {
      ++evalReads;
      return "x";
    },
  };
  const wideAffine = solve({
    measure: {
      operator: "+",
      left: 1,
      right: { operator: "*", left: scale, right: countedX },
    },
    value: 2,
    minimum: -1e308,
    maximum: 1e308,
  });
  assert.ok(wideAffine.success);
  assert.equal(wideAffine.value.dimensions.x, 1_152_921_504_606_846_976);
  assert.ok(evalReads <= 2, `expected <= 2 reads for exact affine extraction, got ${evalReads}`);

  // Infinite target value must fail rather than returning a spurious station.
  const infTarget = solve({
    measure: X,
    value: { operator: "*", left: 1e308, right: 10 },
    minimum: 0,
    maximum: 10,
  });
  assert.ok(!infTarget.success);

  // Nested tiny factors whose combined slope underflows to 0 must not declare constancy and miss the exact endpoint.
  const tiny: number = powerOfTwo(-600);
  const nestedTiny = solve({
    measure: {
      operator: "*",
      left: { operator: "*", left: X, right: tiny },
      right: tiny,
    },
    value: powerOfTwo(-200),
    minimum: 0,
    maximum: powerOfTwo(1000),
  });
  assert.ok(nestedTiny.success, JSON.stringify(nestedTiny));
  assert.equal(nestedTiny.value.dimensions.x, powerOfTwo(1000));
});

test("modelSolve stops nonlinear root closing once residual satisfies measurement accuracy", (): void => {
  let evalReads: number = 0;
  const countedX = {
    get dimension(): string {
      ++evalReads;
      return "x";
    },
  };
  // x^3 = 2 on [0, 3]: nonlinear root at 2^(1/3) ≈ 1.2599210498948732.
  const cubic = solve({
    measure: { operator: "*", left: { operator: "*", left: countedX, right: countedX }, right: countedX },
    value: 2,
    minimum: 0,
    maximum: 3,
  });
  assert.ok(cubic.success);
  assert.ok(Math.abs(cubic.value.dimensions.x! - Math.cbrt(2)) <= 1e-12);
  // 17 station scans (3 x-reads each = 51) + <= 6 Illinois closing trials (<= 18) -> <= 72 total x-reads.
  // Without residual early exit, closing the lagging bracket endpoint to 1e-13 takes extra iterations.
  assert.ok(evalReads <= 72, `expected <= 72 x-reads on cubic root, got ${evalReads}`);
});
