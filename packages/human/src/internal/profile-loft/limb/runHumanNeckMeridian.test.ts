import assert from "node:assert/strict";

import { test } from "vitest";

import { joinHumanNeckSide } from "./joinHumanNeckSide";
import { runHumanNeckMeridian } from "./runHumanNeckMeridian";

const HEIGHTS = { shoulder: 1340, base: 1395, neck: 1432 };
const lines = (at: (height: number) => number, from: number, to: number): number[] =>
  Array.from({ length: 201 }, (_, i) => at(from + (to - from) * i / 200));

test.each([54, 60, 75])("the side of a neck 53 mm wide is one convex line through a base %i mm wide", (base) => {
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
