import assert from "node:assert/strict";
import { test } from "vitest";

import { fitHumanNeckTapes } from "./fitHumanNeckTapes";

test("a last fraction of a millimetre at the radius limit can bring the neck within its tape", () => {
  const body = { neckCircumference: 200 * Math.PI, neckBaseCircumference: 700 };
  const calls: number[] = [];
  // The base already fits. The last 0.0005 mm of radius adds pi/1000
  // to the circumference, enough to close a 0.251 mm shortfall to 0.25.
  const from: number = 120 - 0.0005;
  const fit = fitHumanNeckTapes((size, wide) => {
    calls.push(size);
    return { size, wide, end: 0 as const, girth: body.neckCircumference - 0.251 + 2 * Math.PI * (size - from), base: 700 };
  }, body, 100, [from, 130], 0.25, 12);
  assert.deepEqual(calls, [from, 120]);
  assert.equal(fit.stop, "met");
  assert.ok(fit.drawn.girth !== null);
  assert.ok(Math.abs(fit.drawn.girth - body.neckCircumference) <= 0.25);
  assert.equal(fit.selected, 2);
});

test.each([-1, 1] as const)("a base pinned at %s still lets the neck meet its own tape", (end) => {
  const body = { neckCircumference: 100 * Math.PI, neckBaseCircumference: 400 + end * 80 };
  const sizes: number[] = [];
  const fit = fitHumanNeckTapes((size) => {
    sizes.push(size);
    // Both linear responses share the same reference section.
    const offset = size - 50;
    return { size, wide: size + 10, end, girth: body.neckCircumference + 2 * Math.PI * offset, base: 400 + 4 * offset };
  }, body, 50, [50 + end, 60 + end], 0.25, 12);
  assert.deepEqual(sizes, [50 + end, 50]);
  assert.equal(fit.stop, "stationary");
  assert.equal(fit.selected, 2);
  assert.equal(fit.drawn.girth, body.neckCircumference);
  assert.equal(fit.drawn.base, 400);
});

test("a missing base cannot replace an earlier closed tape or supply a secant", () => {
  const wanted = { neckCircumference: 300, neckBaseCircumference: 360 };
  const radius: number = 300 / (2 * Math.PI);
  const fit = fitHumanNeckTapes((size, wide) => ({
    size, wide, end: 0 as const, girth: 300, base: wide === 60 ? 352 : null,
  }), wanted, radius, [radius, 60], 0.25, 12);
  assert.equal(fit.stop, "missing");
  assert.deepEqual([fit.selected, fit.trials], [1, 2]);
  assert.equal(fit.drawn.base, 352);
});

test("a widening base crossing both tapes recovers from a step that overshoots both", () => {
  const wanted = { neckCircumference: 410, neckBaseCircumference: 475 };
  const fit = fitHumanNeckTapes((size, wide) => ({
    size, wide, end: 0 as const,
    girth: 410 + 4 * (size - 65) + 10 * (wide - 78),
    base: 475 + 2 * (size - 65) + 12 * (wide - 78),
  }), wanted, 65, [65, 80], 0.25, 12);
  assert.equal(fit.stop, "met");
  assert.ok(Math.abs(fit.drawn.size - 65) < 1e-8);
  assert.ok(Math.abs(fit.drawn.wide - 78) < 1e-8);
  assert.ok(fit.trials <= 13);
});

test("uniform trust-region scaling preserves the Newton descent direction on a strongly coupled neck", () => {
  const wanted = { neckCircumference: 463, neckBaseCircumference: 519 };
  // Weak response of neck girth to upper-neck radius beside a strong response to base breadth:
  // independent coordinate clamping rotates the step out of the descent cone.
  const fit = fitHumanNeckTapes((size, wide) => ({
    size, wide, end: 0 as const,
    girth: 463 + 0.8 * (size - 60) + 5 * (wide - 101),
    base: 519 + 0.2 * (size - 60) + 4.5 * (wide - 101),
  }), wanted, 73.7, [72.3, 99.1], 0.25, 12);
  assert.equal(fit.stop, "met");
  assert.ok(Math.abs(fit.drawn.girth! - wanted.neckCircumference) <= 0.25);
  assert.ok(Math.abs(fit.drawn.base! - wanted.neckBaseCircumference) <= 0.25);
});
