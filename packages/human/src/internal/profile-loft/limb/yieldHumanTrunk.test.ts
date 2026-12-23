import assert from "node:assert/strict";
import { test } from "vitest";

import { leanHumanLimb } from "./leanHumanLimb";
import { sinkHumanLimb } from "./sinkHumanLimb";
import { yieldHumanTrunk } from "./yieldHumanTrunk";

const GIRDLE: number = 50;
const REACH = {
  from: 0, root: 0.25, to: 3, tip: 2.5, depth: 0.2, near: 0.1, band: { from: 0.5, to: 1, past: 0.5 },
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

test("the two skins meet on one skin all through the band", (): void => {
  const gap: number = 0.01;
  for (const place of [0.5, 0.6, 0.75, 0.9, 1]) {
    // The limb moves onto the trunk by its share and the trunk onto the limb by the rest.
    const limb: number = leanHumanLimb(LIMB, place, gap, 1);
    const trunk: number = gap + yieldHumanTrunk(LIMB, place, 0, gap, 1);
    assert.ok(Math.abs(limb - trunk) < 1e-6, `${place}: ${limb} and ${trunk}`);
  }
  assert.ok(Math.abs(leanHumanLimb(LIMB, 0.5, gap, 1) - gap) < 1e-6);
  near(leanHumanLimb(LIMB, 1, gap, 1), 0);
});

test("skins that are far apart or face each other stay two skins", (): void => {
  for (const place of [0.5, 0.75, 1]) {
    assert.ok(Math.abs(leanHumanLimb(LIMB, place, 30, 1)) < 1e-9);
    assert.ok(Math.abs(yieldHumanTrunk(LIMB, place, 0, 30, 1)) < 1e-9);
    near(leanHumanLimb(LIMB, place, 2, -1), 0);
    near(yieldHumanTrunk(LIMB, place, 0, 2, -1), 0);
  }
});

test("past the band the trunk dives under the limb", (): void => {
  near(yieldHumanTrunk(LIMB, 1.5, 0, 0, 1), -10);
  near(yieldHumanTrunk(LIMB, 2, 0, -5, 1), -10 + 5 * Math.exp(-((5 / 25) ** 2)));
  // The side that faces the trunk keeps it longer.
  const late = { ...LIMB, reach: { ...REACH, band: { ...REACH.band, late: 0.5 } } };
  near(yieldHumanTrunk(late, 1.5, 0, 0, 1), -10);
  near(yieldHumanTrunk(late, 1.5, 180, 0, 1), 0);
});

test("a limb without a band joins nothing", (): void => {
  const { band: _, ...reach } = REACH;
  assert.deepEqual([leanHumanLimb({ ...LIMB, reach }, 1, 1, 1), yieldHumanTrunk({ ...LIMB, reach }, 1, 0, 1, 1)], [0, 0]);
});
