import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanPhysicalSoleVertex } from "./IHumanPhysicalSoleVertex";
import { plantHumanPhysicalSole } from "./plantHumanPhysicalSole";

function vertex(x: number, y: number, region: NonNullable<IHumanPhysicalSoleVertex["region"]>): IHumanPhysicalSoleVertex {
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

const POSE: IAutoMovieRigidTransform = { position: { x: 3, y: 4, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const HEEL: IHumanPhysicalSoleVertex = vertex(-2, -1, "heel");
const TOE: IHumanPhysicalSoleVertex = vertex(2, 0, "forefoot");
const FLOOR: number = -0.2;

describe("plantHumanPhysicalSole", () => {
  test("places both ends on the floor and preserves the forefoot bearing", () => {
    const planted = plantHumanPhysicalSole(POSE, [HEEL, TOE], FLOOR, { x: 0, y: 0, z: 1 });
    assert(planted);
    const forefoot = TOE.world(planted);
    const rear = HEEL.world(planted);
    assert(Math.abs(forefoot.x - 5) < 1e-9);
    assert(Math.abs(forefoot.y - FLOOR) < 1e-9);
    assert(Math.abs(rear.y - FLOOR) < 1e-9);
    assert(Math.abs(rear.x - (5 - Math.sqrt(17))) < 1e-9);
    assert.equal(POSE.position.y, 4);
  });

  test("refuses an axis that cannot level the sole", () => {
    assert.equal(plantHumanPhysicalSole(POSE, [HEEL, TOE], FLOOR, { x: 0, y: 1, z: 0 }), undefined);
  });
});
