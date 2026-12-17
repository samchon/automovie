import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { WARDROBE_FOOT_BISECTIONS } from "./WARDROBE_FOOT_BISECTIONS";
import { prepareFootwearLean } from "./wardrobe-foot-passage/prepareFootwearLean";
import { wardrobeFootSideBend } from "./wardrobeFootSideBend";

// A shoulder `beside` the bending joint's line and `above` the joint: a side
// bend of b degrees carries it out by above sin b + beside (cos b - 1).
const above: number = 0.4;
const beside: number = 0.19;

describe("wardrobeFootSideBend", () => {
  it("finds the least bend whose offset reaches the need", () => {
    const reads: number[] = [];
    const bend: number = wardrobeFootSideBend(0.1, 35, record(reads));
    const radius: number = Math.hypot(above, beside);
    const exact: number =
      ((Math.asin((0.1 + beside) / radius) - Math.atan2(beside, above)) *
        180) /
      Math.PI;
    assert.ok(bend >= exact, `${bend} clears the need at ${exact}`);
    assert.ok(bend - exact < 0.001, `${bend} is within a thousandth of ${exact}`);
    assert.ok(offset(bend) >= 0.1);
    assert.equal(reads.length, WARDROBE_FOOT_BISECTIONS + 2);
  });

  it("takes no bend when the unbent shoulder already clears", () => {
    const reads: number[] = [];
    assert.equal(wardrobeFootSideBend(0, 35, record(reads)), 0);
    assert.deepEqual(reads, [0]);
  });

  it("keeps the feasible side of a wide angular bracket for both reach predicates", () => {
    // A monotone one-metre lever, with the target just beyond the midpoint.
    // Seventeen halvings of a half-turn alone would miss by 0.00136 degrees.
    const boundary = 90.00001;
    const advance = (angle: number): number => 1 - Math.cos(angle * Math.PI / 180);
    const need = advance(boundary);
    const remaining = (angle: number): number => 2 - advance(angle);
    const reach = remaining(boundary);
    const lean = prepareFootwearLean(remaining, 180, reach);
    for (const angle of [wardrobeFootSideBend(need, 180, advance), lean.fit(reach, true)]) {
      assert.ok(angle >= boundary && angle - boundary < 0.001);
      assert.ok(advance(angle) >= need && remaining(angle) <= reach);
    }
  });

  it("reads a zero-width shoulder bracket once", () => {
    const reads: number[] = [];
    assert.equal(wardrobeFootSideBend(0.1, 0, record(reads)), 0);
    assert.deepEqual(reads, [0]);
  });

  it("takes the whole room when even that falls short", () => {
    const reads: number[] = [];
    assert.equal(wardrobeFootSideBend(0.3, 35, record(reads)), 35);
    assert.deepEqual(reads, [0, 35]);
  });
});

function offset(bend: number): number {
  const angle: number = (bend * Math.PI) / 180;
  return above * Math.sin(angle) + beside * (Math.cos(angle) - 1);
}

function record(reads: number[]): (bend: number) => number {
  return (bend: number): number => {
    reads.push(bend);
    return offset(bend);
  };
}
