import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmShapeBox } from "./prepareHumanArmShapeBox";

const transform: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("prepareHumanArmShapeBox", () => {
  test("packs a hull's least and greatest local coordinates", () => {
    const hull: IAutoMovieMotionHumanArmGeometry.IShape["shape"] = {
      id: "hull",
      material: "wood",
      transform,
      kind: "hull",
      points: [
        { x: 1, y: -2, z: 0.5 },
        { x: -3, y: 4, z: 0 },
        { x: 0, y: 0, z: -1 },
      ],
    };
    assert.deepEqual([...prepareHumanArmShapeBox(hull)!], [-3, -2, -1, 1, 4, 0.5]);
  });

  test("gives no box for a shape that is not a hull", () => {
    const sphere: IAutoMovieMotionHumanArmGeometry.IShape["shape"] = {
      id: "sphere",
      material: "wood",
      transform,
      kind: "sphere",
      radius: 0.1,
    };
    assert.equal(prepareHumanArmShapeBox(sphere), undefined);
  });
});
