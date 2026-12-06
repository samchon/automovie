import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareDropHumanPostureReach } from "./prepareDropHumanPostureReach";

// A 1 m reach with the ankle 0.6 m out horizontally leaves a 0.8 m vertical reach.
const ankle = { x: 0.6, y: 0, z: 0 };
const hip = (y: number) => ({ x: 0, y, z: 0 });

test("reads a hard reach as the hip's height above the vertical reach", () => {
  const drop = prepareDropHumanPostureReach({ limit: 1, limitSquared: 1, width: 0 });
  assert.ok(Math.abs(drop(hip(1), ankle) - 0.2) < 1e-15);
  assert.ok(Math.abs(drop(hip(0.5), ankle) + 0.3) < 1e-15);
});

test("refuses an ankle beyond the reach horizontally", () => {
  const drop = prepareDropHumanPostureReach({ limit: 1, limitSquared: 1, width: 0.1 });
  assert.equal(drop(hip(0), { x: 1, y: 0, z: 0 }), -Infinity);
  assert.equal(drop(hip(0), { x: 0.8, y: 0, z: 0.8 }), -Infinity);
});

test("softens the band below the reach: linear under it, continuous at its start and saturating above", () => {
  const w = 0.1;
  const drop = prepareDropHumanPostureReach({ limit: 1, limitSquared: 1, width: w });
  const start = 0.8 - w;
  assert.ok(Math.abs(drop(hip(0.6), ankle) + 0.1) < 1e-15);
  assert.equal(drop(hip(start), ankle), 0);
  const v = 0.8;
  assert.ok(Math.abs(drop(hip(v), ankle) - (v - (start + w * (1 - Math.exp(-1))))) < 1e-15);
  // Far above the band the hip may drop by at most the band's width more than the hard reach.
  assert.ok(Math.abs(drop(hip(5), ankle) - (5 - 0.8)) < 1e-12);
  // The soft excess never exceeds the excess over the band's start.
  for (const y of [0.71, 0.75, 0.9, 1.2]) assert.ok(drop(hip(y), ankle) <= y - start);
});
