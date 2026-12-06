import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalSupportPoint } from "./preparePhysicalSupportPoint";

describe("preparePhysicalSupportPoint", () => {
  // A quarter turn about Z maps local +X to world +Y.
  const turn: IAutoMovieRigidTransform = {
    position: point(1, 2, 3),
    rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
  };

  it("places the local point through the body's rotation and translation", () => {
    const placed = preparePhysicalSupportPoint(point(1))(turn);
    for (const [key, value] of [["x", 1], ["y", 3], ["z", 3]] as const)
      assert.ok(Math.abs(placed[key] - value) <= 1e-12, `${key}: ${placed[key]}`);
  });

  it("returns a fresh copy of the body origin without a local point", () => {
    const result = preparePhysicalSupportPoint()(turn);
    assert.deepEqual(result, point(1, 2, 3));
    assert.notEqual(result, turn.position);
  });
});

function point(x = 0, y = 0, z = 0): IAutoMovieVector3 {
  return { x, y, z };
}
