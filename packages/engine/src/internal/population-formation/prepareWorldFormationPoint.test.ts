import type { IAutoMovieFormationPlacement } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareWorldFormationPoint } from "./prepareWorldFormationPoint";

function placement(facingDeg: number): IAutoMovieFormationPlacement {
  return {
    id: "unit",
    count: 1,
    layout: { kind: "arc", radius: 1, arcDegrees: 0 },
    seed: 1,
    anchor: { x: 10, y: 2, z: -5 },
    facingDeg,
  };
}

describe("prepareWorldFormationPoint", () => {
  test("adds the anchor and the relief read at the world point", () => {
    const asked: { x: number; z: number }[] = [];
    const world = prepareWorldFormationPoint(placement(0), (point) => {
      asked.push(point);
      return 0.25;
    });
    assert.deepEqual(world({ x: 1, z: 3 }), { x: 11, y: 2.25, z: -2 });
    assert.deepEqual(asked, [{ x: 11, z: -2 }]);
  });

  test("turns the unit frame by its facing about +Y", () => {
    // Facing 90 degrees carries local +Z (front) onto world +X.
    const world = prepareWorldFormationPoint(placement(90), () => 0);
    const point = world({ x: 0, z: 1 });
    assert.ok(Math.abs(point.x - 11) < 1e-12);
    assert.ok(Math.abs(point.z + 5) < 1e-12);
    // Distances to the anchor are kept.
    const turned = world({ x: 3, z: 4 });
    assert.ok(Math.abs(Math.hypot(turned.x - 10, turned.z + 5) - 5) < 1e-12);
  });
});
