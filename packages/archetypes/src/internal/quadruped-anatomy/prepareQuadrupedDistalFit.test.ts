import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareQuadrupedDistalFit } from "./prepareQuadrupedDistalFit";

test("the root disk keeps tangent wrists and allows only swing to recover a horizontal miss", () => {
  const rest = Array.from({ length: 5 }, (_, i) => ({ x: 0, y: -i, z: 0 }));
  const fit = prepareQuadrupedDistalFit(rest, true, []);
  const target = { attachment: rest[0]!, goal: rest[3]!, reach: { minimum: 0, maximum: 3 } };
  const stance = fit.support(target, rest[4]!, false);
  const swing = fit.support(target, rest[4]!, true);
  for (const limb of [stance, swing]) {
    assert.ok(limb.within(0, 0, true));
    assert.equal(limb.read(0, 0, true)?.offset, 0);
    assert.equal(limb.within(0, 1, true), false);
    assert.equal(limb.within(1, 0, false), false);
  }
  assert.equal(stance.within(0, 1, false), false);
  assert.ok(swing.within(0, 1, false));
  assert.equal(swing.read(0, 1, true)?.offset, 1);
});

test("an airborne wrist crosses full clinical reach with bounded speed at constant lift rate", () => {
  // Two unit bars start at a 60 degree bend. The clinical stop leaves
  // 20 degrees, hence the last admissible radius is 2 cos(10 degrees).
  const rest = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: -Math.sqrt(3) / 2, z: -0.5 },
    ...[0, 1, 2].map((d) => ({ x: 0, y: -Math.sqrt(3) - d, z: 0 })),
  ];
  const fit = prepareQuadrupedDistalFit(rest, true, [
    undefined, { min: -60, max: 40 }, undefined, undefined,
  ]);
  const angle = Math.PI / 4;
  const reach = 2 * Math.cos(Math.PI / 18);
  function wrist(lift: number): number {
    const ankle = { x: 0, y: lift - reach - Math.cos(angle), z: 0.5 + Math.sin(angle) };
    const tip = { ...ankle, y: ankle.y - 1 };
    const points = fit.project(rest[0]!, ankle, tip, 0, angle, true, "guided");
    assert.ok(points);
    assert.equal(points[3]!.y, ankle.y);
    assert.equal(points[4]!.y, tip.y);
    assert.ok(Math.abs(Math.hypot(points[2]!.y, points[2]!.z) - reach) < 1e-12);
    return points[2]!.z;
  }
  // Across a square-root cusp a quarter step still travels half the distance.
  const coarse = Math.abs(wrist(4e-7) - wrist(-4e-7));
  const fine = Math.abs(wrist(1e-7) - wrist(-1e-7));
  assert.ok(coarse > 0 && fine < coarse / 3);
});

test("a shoulder stop whose circle misses the wrist line cannot bound its height", () => {
  // Three unit bars. At the rear stop the elbow is at z = -sqrt(3)/2,
  // so even a horizontal radius cannot meet the wrist at z = 1.
  const rest = Array.from({ length: 5 }, (_, i) => ({ x: 0, y: -i, z: 0 }));
  const fit = prepareQuadrupedDistalFit(rest, true, [
    { min: -60, max: 60 }, { min: -150, max: -5 }, undefined, undefined,
  ]);
  const attachment = rest[0]!;
  const goal = { x: 0, y: -1.3, z: 1 };
  const tip = { x: 0, y: -2.3, z: 1 };
  const bounds = fit.vertical({ attachment, goal, reach: { minimum: 0, maximum: 3 } }, false, 0, 0, 0);
  const points = fit.project(attachment, goal, tip, 0, 0, false, true);
  assert.ok(points);
  assert.deepEqual(points[3], goal);
  assert.deepEqual(points[4], tip);
  assert.ok(bounds.minimum <= 0 && bounds.maximum >= 0);
});
