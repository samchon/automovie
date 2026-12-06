import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanPhysicalSoleVertex } from "./IHumanPhysicalSoleVertex";
import { findLowestHumanPhysicalSoleVertex } from "./findLowestHumanPhysicalSoleVertex";

// A vertex carried by an unrotated foot: its world point is the pose's position plus its local offset.
function vertex(x: number, y: number, region: NonNullable<IHumanPhysicalSoleVertex["region"]>): IHumanPhysicalSoleVertex {
  return {
    bone: "foot",
    local: { x, y, z: 0 },
    region,
    world: (pose: IAutoMovieRigidTransform): IAutoMovieVector3 => ({
      x: pose.position.x + x,
      y: pose.position.y + y,
      z: pose.position.z,
    }),
  };
}

const POSE: IAutoMovieRigidTransform = { position: { x: 3, y: 4, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

describe("findLowestHumanPhysicalSoleVertex", () => {
  test("selects the lowest vertex of the named region", () => {
    const heel = vertex(-2, -1, "heel");
    const raised = vertex(-2, 2, "heel");
    const toe = vertex(2, -5, "forefoot");
    assert.equal(findLowestHumanPhysicalSoleVertex([raised, toe, heel], { foot: POSE }, "heel"), heel);
  });

  test("finds nothing for a region without vertices", () => {
    assert.equal(findLowestHumanPhysicalSoleVertex([vertex(-2, -1, "heel")], { foot: POSE }, "forefoot"), undefined);
  });
});
