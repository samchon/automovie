import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareInPhysicalFloorBounds } from "./prepareInPhysicalFloorBounds";

describe("prepareInPhysicalFloorBounds", () => {
  const floor: IAutoMoviePhysicalSimulationInput.IInput["floorBounds"] = {
    min: { x: -2, z: -2 },
    max: { x: 2, z: 2 },
    thickness: 1,
  };
  const sphere: IAutoMoviePhysicalShapeSphere = {
    kind: "sphere",
    id: "sphere",
    material: "solid",
    radius: 1,
    transform: pose(point()),
  };
  const contains = prepareInPhysicalFloorBounds(sphere, floor);

  // A unit sphere fits while |x| + 1 <= 2 and |z| + 1 <= 2.
  for (const [label, position, expected] of [
    ["interior", point(), true],
    ["at the edge", point(1), true],
    ["past the X edge", point(1.5), false],
    ["past the Z edge", point(0, 0, -1.5), false],
  ] as const)
    it(`checks the whole horizontal footprint ${label}`, () => {
      assert.equal(contains(pose(position)), expected);
    });
});

function point(x = 0, y = 0, z = 0): IAutoMovieVector3 {
  return { x, y, z };
}

function pose(position: IAutoMovieVector3): IAutoMovieRigidTransform {
  return { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}
