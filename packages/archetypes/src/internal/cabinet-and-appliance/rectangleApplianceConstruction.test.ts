import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rectangleApplianceConstruction } from "./rectangleApplianceConstruction";

describe("rectangleApplianceConstruction", (): void => {
  test("rings a centred floor rectangle counterclockwise seen from below, starting at its -X -Z corner", (): void => {
    assert.deepEqual(rectangleApplianceConstruction(0.6, 0.4), [
      { x: -0.3, y: 0, z: -0.2 },
      { x: 0.3, y: 0, z: -0.2 },
      { x: 0.3, y: 0, z: 0.2 },
      { x: -0.3, y: 0, z: 0.2 },
    ]);
  });

  test("encloses its width times its depth", (): void => {
    const ring = rectangleApplianceConstruction(0.6, 0.4);
    // The shoelace sum over the XZ ring.
    const area: number = ring.reduce((sum: number, point, index: number): number => {
      const next = ring[(index + 1) % ring.length] ?? point;
      return sum + point.x * next.z - next.x * point.z;
    }, 0) / 2;
    assert.ok(Math.abs(Math.abs(area) - 0.24) <= 1e-12);
  });
});
