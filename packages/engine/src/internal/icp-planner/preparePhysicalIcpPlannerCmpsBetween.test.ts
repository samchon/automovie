import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalIcpPlannerCmpsBetween } from "./preparePhysicalIcpPlannerCmpsBetween";

// A 0.2 m by 0.1 m sole centred on its frame origin; forward +x puts left at -z.
const polygon = [{ x: -0.1, y: -0.05 }, { x: 0.1, y: -0.05 }, { x: 0.1, y: 0.05 }, { x: -0.1, y: 0.05 }];
const frame = { origin: { x: 0, z: 0 }, forward: { x: 1, z: 0 } };
const parameters = {
  entryOffset: { x: 0.01, y: 0.02 },
  exitOffset: { x: 0.03, y: 0.01 },
  entryBounds: { min: 0, max: 0.05 },
  exitBounds: { min: -0.04, max: 0.08 },
  stepLengthFactor: 1 / 3,
  safeDistance: 0.01,
  chicken: 0.5,
};
const near = (a: { x: number; z: number }, b: { x: number; z: number }): boolean =>
  Math.abs(a.x - b.x) < 1e-12 && Math.abs(a.z - b.z) < 1e-12;

describe("preparePhysicalIcpPlannerCmpsBetween", () => {
  // Two equal soles 0.2 m apart in z: their joint hull's centroid is z = -0.1.
  const first = { side: "left" as const, frame, polygon };
  const second = { side: "right" as const, frame: { origin: { x: 0, z: -0.2 }, forward: { x: 1, z: 0 } }, polygon };
  const at = (chicken: number) => preparePhysicalIcpPlannerCmpsBetween(first, { ...parameters, chicken })(second);

  test("runs from the first centroid through the joint centroid to the second", () => {
    assert.ok(near(at(0), { x: 0, z: 0 }));
    assert.ok(near(at(0.25), { x: 0, z: -0.05 }));
    assert.ok(near(at(0.5), { x: 0, z: -0.1 }));
    assert.ok(near(at(1), { x: 0, z: -0.2 }));
  });

  test("clamps the chicken fraction to [0, 1]", () => {
    assert.ok(near(at(-1), at(0)));
    assert.ok(near(at(2), at(1)));
  });
});
