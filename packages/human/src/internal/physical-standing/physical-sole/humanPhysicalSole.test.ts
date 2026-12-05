import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import type { IHumanPhysicalSoleVertex } from "./IHumanPhysicalSoleVertex";
import { findLowestHumanPhysicalSoleVertex } from "./findLowestHumanPhysicalSoleVertex";
import { plantHumanPhysicalSole } from "./plantHumanPhysicalSole";

describe("humanPhysicalSole", () => {
  const pose: IAutoMovieRigidTransform = {
    position: { x: 3, y: 4, z: 1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const heel = vertex(-2, -1, "heel");
  const toe = vertex(2, 0, "forefoot");
  const floor = -0.2;

  test("places both ends on the floor and preserves the forefoot bearing", () => {
    const planted = plantHumanPhysicalSole(pose, [heel, toe], floor, { x: 0, y: 0, z: 1 });
    assert(planted);
    const forefoot = toe.world(planted);
    const rear = heel.world(planted);
    assert(Math.abs(forefoot.x - 5) < 1e-9);
    assert(Math.abs(forefoot.y - floor) < 1e-9);
    assert(Math.abs(rear.y - floor) < 1e-9);
    assert(Math.abs(rear.x - (5 - Math.sqrt(17))) < 1e-9);
    assert.equal(pose.position.y, 4);
  });

  test("selects the lowest named region and refuses a nonleveling axis", () => {
    const raised = vertex(-2, 2, "heel");
    assert.equal(findLowestHumanPhysicalSoleVertex([raised, toe, heel], { foot: pose }, "heel"), heel);
    assert.equal(findLowestHumanPhysicalSoleVertex([heel], { foot: pose }, "forefoot"), undefined);
    assert.equal(
      plantHumanPhysicalSole(pose, [heel, toe], floor, { x: 0, y: 1, z: 0 }),
      undefined,
    );
  });
});

function vertex(
  x: number,
  y: number,
  region: NonNullable<IHumanPhysicalSoleVertex["region"]>,
): IHumanPhysicalSoleVertex {
  return {
    bone: "foot",
    local: { x, y, z: 0 },
    region,
    world: (pose: IAutoMovieRigidTransform): IAutoMovieVector3 => {
      const { x: a, y: b, z: c, w: d } = pose.rotation;
      return {
        x: pose.position.x + (1 - 2 * (b * b + c * c)) * x + 2 * (a * b - c * d) * y,
        y: pose.position.y + 2 * (a * b + c * d) * x + (1 - 2 * (a * a + c * c)) * y,
        z: pose.position.z + 2 * (a * c - b * d) * x + 2 * (b * c + a * d) * y,
      };
    },
  };
}
