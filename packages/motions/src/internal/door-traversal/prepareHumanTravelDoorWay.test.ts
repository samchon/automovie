import type {
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionObstacleAperture,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTravelDoorWay } from "./prepareHumanTravelDoorWay";

const DOOR: IAutoMovieMotionObstacleAperture = {
  id: "door",
  at: { x: 10, y: 0.3, z: 3 },
  across: { x: 0, y: 0, z: 1 },
  width: 0.9,
  height: 2,
};
const WALL: IAutoMovieMotionHumanObstacle = {
  subject: "hall",
  footprint: [
    { x: 9.9, y: 0, z: 0 },
    { x: 10.1, y: 0, z: 0 },
    { x: 10.1, y: 0, z: 7 },
    { x: 9.9, y: 0, z: 7 },
  ],
  bottom: 0,
  top: 2.5,
  apertures: [DOOR],
};

describe("doorway crossing", () => {
  it("points away from either side of the same opening", () => {
    const read = prepareHumanTravelDoorWay([WALL], { through: "hall" });
    const fromEast = read({ x: 12, y: 0, z: 3 });
    const fromWest = read({ x: 7, y: 0, z: 3 });
    assert.equal(fromEast.opening, DOOR);
    assert.equal(fromEast.out.x, -1);
    assert.equal(fromWest.out.x, 1);
    assert.deepEqual(fromEast.along(1.5), { x: 8.5, y: 0, z: 3 });
    assert.deepEqual(fromWest.along(1.5), { x: 11.5, y: 0, z: 3 });
  });

  it("lists authored alternatives when there is no unique opening", () => {
    const entry: IAutoMovieMotionHumanObstacle = {
      ...WALL,
      apertures: [DOOR, { ...DOOR, id: "arch" }],
    };
    assert.throws(
      () => prepareHumanTravelDoorWay([entry], { through: "hall" }),
      {
        kind: "affordance",
        axis: "aperture",
        value: null,
        feasible: { kind: "alternatives", values: ["door", "arch"] },
      },
    );
    const read = prepareHumanTravelDoorWay([entry], {
      through: "hall",
      aperture: "arch",
    });
    assert.equal(read({ x: 12, y: 0, z: 3 }).opening.id, "arch");
  });
});
