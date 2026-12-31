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
  assert.ok(Math.abs(result.value.dimensions.x! - 1) <= 1e-9);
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

test("modelSolve solves x^3 = 2 over [0, 3] within 1e-9 with bounded evaluations", (): void => {
  let evalReads: number = 0;
  const countedX = {
    get dimension(): string {
      ++evalReads;
      return "x";
    },
  };
  const cubic = solve({
    measure: { operator: "*", left: { operator: "*", left: countedX, right: countedX }, right: countedX },
    value: 2,
    minimum: 0,
    maximum: 3,
  });
  assert.ok(cubic.success);
  assert.ok(Math.abs(cubic.value.dimensions.x! - Math.cbrt(2)) <= 1e-9);
  assert.ok(evalReads <= 72, `expected <= 72 x-reads on cubic root, got ${evalReads}`);

  // Discriminating per-station cubic control: outline evaluation reads countedOutlineX on every
  // station and Brent closing trial (unlike folded expressions), proving closing stops at 1e-9.
  // Perimeter of 2-vertex outline (0,0)->(x^3,0)->(0,0) is 2*x^3 = 4 -> x = cbrt(2).
  let outlineCubicReads: number = 0;
  const countedOutlineX = {
    get dimension(): string {
      ++outlineCubicReads;
      return "x";
    },
  };
  const ratioX = { operator: "/", left: countedOutlineX, right: { dimension: "unit" } } as const;
  const cubicOutline = drawModel({
    family: "cubic-outline",
    units: { x: "m", unit: "m", target: "m" },
    fixed: { unit: 1, target: 4 },
    laws: {
      x: {
        type: "solve",
        measure: {
          outline: [
            { x: 0, y: 0 },
            {
              x: {
                operator: "*",
                left: { operator: "*", left: countedOutlineX, right: ratioX },
                right: ratioX,
              },
              y: 0,
            },
          ],
        },
        value: { dimension: "target" },
        minimum: 0,
        maximum: 3,
      },
    },
  });
  assert.ok(cubicOutline.success, JSON.stringify(cubicOutline));
  assert.ok(Math.abs(cubicOutline.value.dimensions.x! - Math.cbrt(2)) <= 1e-9);
  // The stations lie 3/16 apart, so the eighth at 1.3125 is the first one past cbrt(2) and the scan
  // ends there. 1 mention-scan (1 read) + 8 stations (24 reads) + <= 6 closing trials (18 reads) <= 45.
  assert.ok(
    outlineCubicReads > 24 && outlineCubicReads <= 45,
    `expected per-station cubic outline reads in (24, 45], got ${outlineCubicReads}`,
  );
});

test("modelSolve bounds the inverse variable to 1e-9 on flat slopes, refines steep residuals, and stops well-conditioned roots at 1e-9", (): void => {
  // 1. Flat-slope witness: f(x) = 1 + 1e-8 * (x^3 - 2) = 1.
  //    Measurement residual |f(x) - 1| <= 1e-9 holds across |x - cbrt(2)| <= ~2e-2, so residual-only
  //    stopping (even at 2.5e-13) leaves |x - cbrt(2)| > 1e-7. Bounding the live bracket to 1e-9 keeps x exact to 1e-9.
  const flat = solve({
    measure: {
      operator: "+",
      left: 1,
      right: {
        operator: "*",
        left: 1e-8,
        right: {
          operator: "-",
          left: { operator: "*", left: { operator: "*", left: X, right: X }, right: X },
          right: 2,
        },
      },
    },
    value: 1,
    minimum: 0,
    maximum: 3,
  });
  assert.ok(flat.success);
  assert.ok(
    Math.abs(flat.value.dimensions.x! - Math.cbrt(2)) <= 1e-9,
    `flat-slope inverse variable error ${Math.abs(flat.value.dimensions.x! - Math.cbrt(2))}`,
  );

  // 2. Steep-slope positive control: f(x) = 1 + (x - 1) / (1e-6 + max(x - 1, 1 - x)) = 1.
  //    Bounded in [0, 2] so accuracy = 2e-9, yet slope at x = 1 is 1e6: a 1e-9 bracket leaves
  //    |miss| ~ 1e-3 >> 2e-9, so continuation refines until |miss| <= accuracy (|x - 1| <= 2e-15).
  const dx = { operator: "-", left: X, right: 1 } as const;
  const negDx = { operator: "-", left: 1, right: X } as const;
  const steep = solve({
    measure: {
      operator: "+",
      left: 1,
      right: {
        operator: "/",
        left: dx,
        right: {
          operator: "+",
          left: 1e-6,
          right: { operator: "max", left: dx, right: negDx },
        },
      },
    },
    value: 1,
    minimum: 0,
    maximum: 3,
  });
  assert.ok(steep.success);
  assert.ok(Math.abs(steep.value.dimensions.x! - 1) <= 1e-12);

  // 3. Well-conditioned nonlinear outline: stopping at 1e-9 bracket width avoids 1e-13 tail steps.
  let outlineEvals: number = 0;
  const hullInput: IAutoMovieModelDraw = {
    family: "hull",
    units: { half: "m", depth: "m", side: "m", round: "m" },
    fixed: { depth: 1, side: 0.5, round: Math.PI + 3 },
    limits: { half: { minimum: 0, maximum: "round", unit: "m", source: "A section is wider than nothing." } },
    laws: {
      half: {
        type: "solve",
        measure: {
          outline: [
            {
              center: { x: 0, y: 0 },
              radii: {
                get x() {
                  ++outlineEvals;
                  return { dimension: "half" } as const;
                },
                y: { dimension: "depth" },
              },
              from: 180,
              to: 360,
            },
            { x: { dimension: "half" }, y: { dimension: "side" } },
            { x: { operator: "*", left: -1, right: { dimension: "half" } }, y: { dimension: "side" } },
          ],
        },
        value: { dimension: "round" },
      },
    },
  };
  const hullRes = drawModel(hullInput);
  assert.ok(hullRes.success);
  assert.ok(Math.abs(hullRes.value.dimensions.half! - 1) <= 1e-9);
  // The breadth of 1 lies between the third and fourth stations, (pi + 3) / 16 apart, where the scan
  // ends. 1 scan (outlineEntryMentions) + 4 stations + <= 5 Illinois steps to 1e-9 bracket <= 11.
  assert.ok(outlineEvals <= 11, `expected <= 11 outline evaluations, got ${outlineEvals}`);
});
