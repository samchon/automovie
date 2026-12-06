import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePlaceShapeSupport } from "../support/preparePlaceShapeSupport";
import { prepareReadShapeSupport } from "../support/prepareReadShapeSupport";
import { physicalShapePenetration } from "./physicalShapePenetration";

it("recovers the box overlap along the separating axis using prepared world support", () => {
  const pose: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const box: IAutoMoviePhysicalShapeBox = {
    id: "box",
    kind: "box",
    material: "solid",
    halfExtents: { x: 1, y: 1, z: 1 },
    transform: pose,
  };
  const place = preparePlaceShapeSupport(box);
  const support = prepareReadShapeSupport(box);
  const first = support(place(pose));
  const second = support(place({ ...pose, position: { x: 1.5, y: 0.1, z: 0.2 } }));
  const overlap = physicalShapePenetration(first, second);
  assert(overlap !== null);
  assert(Math.abs(overlap.depth - 0.5) < 1e-12);
  assert(Math.abs(overlap.normal.x - 1) < 1e-12);
  assert(Math.abs(overlap.pointA.x - 1) < 1e-12);
  assert(Math.abs(overlap.pointB.x - 0.5) < 1e-12);

  const apart = support(place({ ...pose, position: { x: 2.5, y: 0.1, z: 0.2 } }));
  assert.equal(physicalShapePenetration(first, apart), null);
});
