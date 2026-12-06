import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalShapePairDistance } from "./preparePhysicalShapePairDistance";
import { readPhysicalShapeWires } from "./readPhysicalShapeWires";

describe("physical shape pair distance", () => {
  it("returns the signed sphere gap and preserves an already lower bound", () => {
    const a: IAutoMoviePhysicalShapeSphere = {
      id: "a",
      kind: "sphere",
      material: "solid",
      radius: 0.5,
      transform: POSE,
    };
    const distance = preparePhysicalShapePairDistance(a, { ...a, id: "b", radius: 0.25 });
    assert.equal(distance(POSE, at(1.5)), 0.75);
    assert.equal(distance(POSE, at(0.25)), -0.5);
    assert.equal(distance(POSE, at(1.5), 0.25), 0.25);
  });

  it("keeps the ordered box edges and signed corner coordinates", () => {
    const wires = readPhysicalShapeWires({
      id: "box",
      kind: "box",
      material: "solid",
      halfExtents: { x: 1, y: 2, z: 3 },
      transform: POSE,
    });
    assert.equal(wires.segments.length, 12);
    assert.equal(wires.radius, 0);
    assert.deepEqual(wires.segments[0], [
      { x: -1, y: -2, z: -3 },
      { x: 1, y: -2, z: -3 },
    ]);
    assert.deepEqual(wires.segments[11], [
      { x: 1, y: 2, z: -3 },
      { x: 1, y: 2, z: 3 },
    ]);
  });
});

const POSE: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function at(x: number): IAutoMovieRigidTransform {
  return { ...POSE, position: { x, y: 0, z: 0 } };
}
