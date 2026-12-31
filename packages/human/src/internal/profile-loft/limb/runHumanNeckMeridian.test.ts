import assert from "node:assert/strict";

import { test, vi } from "vitest";

import { joinHumanNeckSide } from "./joinHumanNeckSide";
import { runHumanNeckMeridian } from "./runHumanNeckMeridian";

const HEIGHTS = { shoulder: 1340, base: 1395, neck: 1432 };

test("a measured side neck tangent belongs to both adjacent spans", () => {
  const widths = { shoulder: 182, base: 75, neck: 53 };
  const run = runHumanNeckMeridian(widths, HEIGHTS, 45);
  assert.equal(run.limited, undefined);
  // A 45 degree tangent runs one millimetre outward per millimetre down.
  for (const step of [-0.001, 0.001])
    assert.ok(Math.abs((75 - run.at(HEIGHTS.base + step)) / step - 1) < 0.0001);
  assert.equal(run.at(HEIGHTS.shoulder), widths.shoulder);
  assert.equal(run.at(HEIGHTS.neck), widths.neck);
  assert.ok(runHumanNeckMeridian(widths, HEIGHTS, 0).limited! > 0);
  assert.ok(runHumanNeckMeridian(widths, HEIGHTS, 90).limited! < 90);
});
const lines = (at: (height: number) => number, from: number, to: number): number[] =>
  Array.from({ length: 201 }, (_, i) => at(from + (to - from) * i / 200));

test.each([54, 60, 75, 96])("the side of a neck 53 mm wide is one convex line through a base %i mm wide", (base) => {
  const run = runHumanNeckMeridian({ shoulder: 182, base, neck: 53 }, HEIGHTS);
  assert.equal(run.base, base);
  assert.ok(Math.abs(run.at(1340) - 182) < 1e-9 && Math.abs(run.at(1395) - base) < 1e-9 && run.at(1432) === 53);
  assert.ok(run.turn > 0 && run.turn <= 1);
  const falls: number[] = lines(run.at, 1340, 1440).flatMap((one, i, all) => (i ? [all[i - 1]! - one] : []));
  // It narrows ever slower up into the neck and never widens again.
  assert.ok(falls.every((fall, i) => fall >= -1e-9 && (i === 0 || fall <= falls[i - 1]! + 1e-9)));
  // A broader base makes the side nowhere narrower, and neither does a thicker neck over the same base.
  for (const [wider, from] of [[{ base: base + 1, neck: 53 }, 1340], [{ base, neck: 53.5 }, 1395]] as const) {
    const { at } = runHumanNeckMeridian({ shoulder: 182, ...wider }, HEIGHTS);
    assert.ok(lines(at, from, 1440).every((one, i) => one >= lines(run.at, from, 1440)[i]! - 1e-9));
  }
});

test("the broad neck base meets the upright shaft without a crease", () => {
  // A tangent circle of radius 4 mm bounds the same turn as the exposed
  // shaft check. A vertical tangent by itself permits unbounded curvature.
  const { at } = runHumanNeckMeridian({ shoulder: 182, base: 96, neck: 53 }, HEIGHTS);
  for (const h of [1, 0.5, 0.25]) {
    const offset = at(HEIGHTS.neck - h) - 53;
    assert.ok(offset >= 0 && offset <= 4 - Math.sqrt(16 - h * h), String(offset));
  }
});

test("one reading of each level prepares broad neck sections without a power evaluation", () => {
  // Halfway between shoulder and shaft, 85 lies on the parabola through
  // both. At 90 the two parabolas meet. At 100 a straight shoulder line
  // meets the shaft parabola at height 200/3. At 110 only a line fits.
  const expected = (base: number, y: number): number => {
    if (base === 110) return 160 - y;
    const left = 100 - y;
    if (base === 100) return y <= 200 / 3 ? 160 - 1.2 * y : 60 + 0.018 * left * left;
    if (base === 90) return y <= 50 ? 160 - 1.6 * y + 0.004 * y * y : 60 + 0.012 * left * left;
    return 60 + 0.01 * left * left;
  };
  const faults = [];
  for (const count of [16, 32]) {
    for (const base of [85, 90, 100, 100, 110, 85]) {
      const reads: [number, number, number] = [0, 0, 0];
      const heights = {
        get shoulder() { ++reads[0]; return 0; },
        get base() { ++reads[1]; return 50; },
        get neck() { ++reads[2]; return 100; },
      };
      const input = Array.from({ length: count + 1 }, (_, i) => (13 * i % (count + 1)) * 100 / count);
      // Binary64 logarithms and powers split the arguments into words.
      const words = vi.spyOn(DataView.prototype, "setFloat64");
      const result = (() => {
        try {
          const line = runHumanNeckMeridian({ shoulder: 160, base, neck: 60 }, heights);
          const values = input.map(line.at);
          const backwards = input.slice().reverse().map(line.at);
          return { values, backwards, writes: words.mock.calls.length };
        } finally {
          words.mockRestore();
        }
      })();
      assert.deepEqual(result.backwards.reverse(), result.values);
      const error = Math.max(...result.values.map((x, i) => Math.abs(x - expected(base, input[i]!))));
      if (!(error < 1e-9) || reads.some((n) => n !== 1) || result.writes !== 0)
        faults.push({ count, base, reads, writes: result.writes, error });
    }
  }
  assert.deepEqual(faults, []);
});

test("the narrow base retains its cubic upper outline", () => {
  const line = runHumanNeckMeridian(
    { shoulder: 160, base: 72.5, neck: 60 },
    { shoulder: 0, base: 50, neck: 100 },
  );
  for (let y = 50; y <= 100; ++y) {
    const left = 1 - y / 100;
    assert.ok(Math.abs(line.at(y) - (60 + 100 * left * left * left)) < 1e-9);
  }
});

test("a base inside the neck or outside of the straight line to the shoulder takes the nearest convex one", () => {
  const least = runHumanNeckMeridian({ shoulder: 182, base: 40, neck: 53 }, HEIGHTS);
  assert.deepEqual([least.base, least.turn, least.at(1395), least.at(1410)], [53, 0, 53, 53]);
  const most = runHumanNeckMeridian({ shoulder: 182, base: 170, neck: 53 }, HEIGHTS);
  assert.ok(Math.abs(most.base - (53 + 129 * 37 / 92)) < 1e-9 && Math.abs(most.turn - 1) < 1e-9);
  assert.ok(Math.abs(most.at(1367.5) - (182 + most.base) / 2) < 1e-9);
});

const AT = { leave: 1430, angle: 1465, ear: 1518 };
test.each([
  ["a narrow neck", 48], ["a neck as broad as the jaw", 54], ["a neck broader than the jaw", 58],
])("the side widens from %s to the ear without a ring at the angle of the jaw", (_, neck) => {
  const side = joinHumanNeckSide(() => neck, AT, 54, { half: 69, slope: 0.08 }, 10);
  const line: number[] = lines(side, 1420, 1518);
  assert.ok(line.every((one, i) => i === 0 || one >= line[i - 1]! - 1e-9));
  assert.ok(line.every((one) => one >= neck - 1e-9));
  assert.ok(side(1430) === neck && Math.abs(side(1518) - 69) < 1e-9);
  // One hollow over the neck and one round over the jaw: the slope grows once and falls once.
  const bends: number[] = line.slice(2).map((one, i) => Math.sign(Math.round(1e6 * (one - 2 * line[i + 1]! + line[i]!)))).filter((bend) => bend !== 0);
  assert.equal(bends.filter((bend, i) => i > 0 && bend !== bends[i - 1]).length, 1, bends.join(""));
  // The former side arrived level at the angle and stood out there. Through the angle the jaw goes on leaning.
  assert.ok(side(1470) - side(1465) > 0.5 || neck > 54);
});

test("a neck broader than the head runs out into the skull at the ear", () => {
  const side = joinHumanNeckSide((height) => 100 + 0.02 * (height - 1465), AT, 60, { half: 79, slope: 0 }, 11);
  const line: number[] = lines(side, 1465, 1518);
  assert.ok(Math.abs(line[0]! - 100) < 1e-9 && Math.abs(line.at(-1)! - 79) < 1e-9);
  // It goes on with the slope of the neck, turns once and meets the skull without a corner.
  const farthest: number = line.indexOf(Math.max(...line));
  assert.ok(line[1]! > line[0]! && line.every((one, i) => i === 0 || (i <= farthest ? one >= line[i - 1]! : one <= line[i - 1]! + 1e-9)));
  assert.ok(Math.abs((line.at(-1)! - line.at(-2)!) / (53 / 200)) < 0.05);
});
