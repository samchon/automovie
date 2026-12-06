import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { geometryBoatOars } from "./geometryBoatOars";

describe("geometryBoatOars", (): void => {
  test("sets the lock span and lever arms from the boat and blade dimensions", (): void => {
    const oar = geometry();
    assert.equal(oar.span, 1.4);
    near(oar.pivot, 0.29);
    near(oar.inboard, 0.7508);
    near(oar.outboard, 0.7508 * 18 / 7);
  });

  test("rests the upper root at the waterline and lifts the lower tip to touch and clearance heights", (): void => {
    const oar = geometry();
    const tip: number = 0.7508 * 18 / 7;
    const rest: number = oar.rest * Math.PI / 180;
    near(0.29 - (tip - 0.55) * Math.sin(rest) + 0.08 * Math.cos(rest), 0);
    for (const [lift, height] of [[oar.touch, 0], [oar.clear, 0.1]] satisfies [number, number][]) {
      const angle: number = (oar.rest - lift) * Math.PI / 180;
      near(0.29 - tip * Math.sin(angle) - 0.08 * Math.cos(angle), height);
    }
  });
});

function geometry(): ReturnType<typeof geometryBoatOars> {
  return geometryBoatOars({ beam: 1.4, depth: 0.42, draft: 0.18, bladeLength: 0.55, bladeWidth: 0.16 });
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 128 * Number.EPSILON, `Expected ${expected}, got ${actual}`);
}
