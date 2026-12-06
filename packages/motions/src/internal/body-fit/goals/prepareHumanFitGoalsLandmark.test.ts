import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieResolvedBone } from "@automovie/interface";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFitGoalsLandmark } from "./prepareHumanFitGoalsLandmark";

describe("prepareHumanFitGoalsLandmark", () => {
  const s: number = Math.SQRT1_2;
  const bones: IAutoMovieResolvedBone[] = [];
  bones[AutoMovieEngineBoneIndex.leftShoulder] = {
    bone: "leftShoulder",
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition: { x: 0.2, y: 1.4, z: 0 },
    // A quarter turn about +z maps local +x to world +y.
    worldRotation: { x: 0, y: 0, z: s, w: s },
  };
  bones[AutoMovieEngineBoneIndex.rightShoulder] = {
    bone: "rightShoulder",
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition: { x: -0.2, y: 1.4, z: 0.1 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
  };

  test("places a joint at its bone and an offset point in the bone's frame", () => {
    assert.deepEqual(prepareHumanFitGoalsLandmark([{ bone: "rightShoulder" }])(bones), { x: -0.2, y: 1.4, z: 0.1 });
    const offset = prepareHumanFitGoalsLandmark([{ bone: "leftShoulder", point: { x: 0.1, y: 0, z: 0 } }])(bones);
    assert.ok(Math.abs(offset.x - 0.2) < 1e-15 && Math.abs(offset.y - 1.5) < 1e-15 && Math.abs(offset.z) < 1e-15);
  });

  test("averages several points", () => {
    const middle = prepareHumanFitGoalsLandmark([{ bone: "leftShoulder" }, { bone: "rightShoulder" }])(bones);
    assert.ok(Math.abs(middle.x) < 1e-15 && Math.abs(middle.y - 1.4) < 1e-15 && Math.abs(middle.z - 0.05) < 1e-15);
  });

  test("refuses a bone the reading lacks", () => {
    assert.throws(() => prepareHumanFitGoalsLandmark([{ bone: "head" }])(bones), /head/);
  });
});
