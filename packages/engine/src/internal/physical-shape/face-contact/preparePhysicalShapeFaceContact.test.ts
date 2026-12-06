import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalShapeFaceContact } from "./preparePhysicalShapeFaceContact";

it("keeps the signed sphere support and refuses lateral separation for either outline winding", () => {
  const face: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const sphere: IAutoMoviePhysicalShapeSphere = {
    id: "ball",
    kind: "sphere",
    material: "solid",
    radius: 0.5,
    transform: face,
  };
  const outline: IAutoMovieVector3[] = [
    { x: -1, y: 0, z: -1 },
    { x: 1, y: 0, z: -1 },
    { x: 1, y: 0, z: 1 },
    { x: -1, y: 0, z: 1 },
  ];
  for (const points of [outline, [...outline].reverse()]) {
    const read = preparePhysicalShapeFaceContact(face, points)(sphere);
    assert.deepEqual(read({ ...face, position: { x: 0, y: 0.25, z: 0 } }), {
      point: { x: 0, y: 0, z: 0 },
      clearance: -0.25,
    });
    assert.equal(read({ ...face, position: { x: 2, y: 0.25, z: 0 } }), undefined);
  }
});
