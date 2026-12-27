import assert from "node:assert/strict";
import { test } from "vitest";

import { leanHumanLimb } from "./leanHumanLimb";
import { sinkHumanLimb } from "./sinkHumanLimb";

const GIRDLE: number = 50;
const REACH = {
  from: 0, root: 0.25, to: 3, tip: 2.5, depth: 0.2, band: { from: 0.5, to: 1, near: 0.1 },
};
const LIMB = { reach: REACH, girdle: GIRDLE };

const near = (actual: number, expected: number): void =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);

test("an end dives by its depth and the skin between the dives stays", (): void => {
  near(sinkHumanLimb(LIMB, 0, 40), 10);
  near(sinkHumanLimb(LIMB, 3, 40), 10);
  for (const place of [0.25, 1, 2.5]) near(sinkHumanLimb(LIMB, place, 40), 0);
  // A dive at the sides alone leaves the front.
  const sided = { ...LIMB, reach: { ...REACH, sides: true as const } };
  near(sinkHumanLimb(sided, 0, 0), 10);
  near(sinkHumanLimb(sided, 0, 90), 0);
});

test("a skin passes from its neighbour's to its own over the band", (): void => {
  const gap: number = 0.01;
  assert.ok(Math.abs(leanHumanLimb(LIMB, 0.5, gap, 1) - gap) < 1e-6);
  assert.ok(Math.abs(leanHumanLimb(LIMB, 0.75, gap, 1) - gap / 2) < 1e-6);
  near(leanHumanLimb(LIMB, 1, gap, 1), 0);
});

test("skins that are far apart or face each other stay two skins", (): void => {
  for (const place of [0.5, 0.75, 1]) {
    assert.ok(Math.abs(leanHumanLimb(LIMB, place, 30, 1)) < 1e-9);
    near(leanHumanLimb(LIMB, place, 2, -1), 0);
  }
});

test("a limb that stands out of the trunk goes in however far", (): void => {
  for (const gap of [-1, -10, -30])
    for (const facing of [1, 0.2, 0]) near(leanHumanLimb(LIMB, 0.5, gap, facing), gap);
  near(leanHumanLimb(LIMB, 1, -30, 1), 0);
});

test("a skin without a band or without its limit keeps its own place", (): void => {
  const { band, ...reach } = REACH;
  near(leanHumanLimb({ ...LIMB, reach }, 0.5, 1, 1), 0);
  near(leanHumanLimb({ ...LIMB, reach: { ...reach, band: { from: band.from, to: band.to } } }, 0.5, 1, 1), 0);
});
