import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieResolvedBone } from "@automovie/interface";
import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { preparePlaced } from "./preparePlaced";

describe("preparePlaced", () => {
  test("carries the rider's local point with its bone's world rotation and position", () => {
    const bones: IAutoMovieResolvedBone[] = [];
    // A quarter turn about +y maps local +x to world -z.
    const s: number = Math.SQRT1_2;
    bones[AutoMovieEngineBoneIndex.leftFoot] = {
      bone: "leftFoot",
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldPosition: { x: 1, y: 0.1, z: 2 },
      worldRotation: { x: 0, y: s, z: 0, w: s },
    };
    const placed = preparePlaced({ bone: "leftFoot", local: { x: 0.2, y: 0, z: 0 }, world: { x: 0, y: 0, z: 0 } })(bones);
    assert.ok(Math.abs(placed.x - 1) < 1e-15);
    assert.ok(Math.abs(placed.y - 0.1) < 1e-15);
    assert.ok(Math.abs(placed.z - 1.8) < 1e-15);
  });
});
