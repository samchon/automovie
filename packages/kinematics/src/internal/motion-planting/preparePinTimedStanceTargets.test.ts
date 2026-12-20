import { plantedFoot } from "../test/engine/plantedFoot";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { preparePinTimedStanceTargets } from "./preparePinTimedStanceTargets";

describe("preparePinTimedStanceTargets", () => {
  const feet = [{ foot: "leftFoot", index: 0 }] as const;
  const frames = (ys: number[]) => ys.map((y, i) => plantedFoot(i, y, 0));
  test("pins a stance against a moving support and re-plants where the retained height changes at a boundary", () => {
    // The support rises by 0.1 at t = 0.2.
    const support = { boundaries: [0.2], at: (t: number) => (t < 0.2 ? 0 : 0.1) };
    const pin = preparePinTimedStanceTargets(feet, 0.01, support)([0, 0.1, 0.2, 0.3]);
    const { plants } = pin(frames([0, 0, 0.1, 0.1]));
    assert.deepEqual(plants.map((p) => [p.start, p.end, p.position.y]), [[0, 0.1, 0], [0.2, 0.3, 0.1]]);
  });
  test("keeps one plant across a boundary where the support holds still", () => {
    const support = { boundaries: [0.1], at: () => 0 };
    const { plants } = preparePinTimedStanceTargets(feet, 0.01, support)([0, 0.1, 0.2])(frames([0, 0, 0]));
    assert.equal(plants.length, 1);
    assert.equal(plants[0]!.end, 0.2);
  });
  test("records a touchdown velocity only for a run entered from swing", () => {
    const support = { boundaries: [], at: () => 0 };
    const { plants } = preparePinTimedStanceTargets(feet, 0.01, support)([0, 0.5])(frames([0.5, 0]));
    assert.deepEqual(plants[0]!.touchdown, { x: 2, y: -1, z: 0 });
  });
});
