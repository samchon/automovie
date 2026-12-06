import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalShapeGjkSupport } from "./preparePhysicalShapeGjkSupport";

const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("preparePhysicalShapeGjkSupport", () => {
  it("selects the positive box corner and the capsule's upper core end on ties", () => {
    const box = preparePhysicalShapeGjkSupport({
      kind: "box",
      id: "box",
      material: "solid",
      halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
      transform: ORIGIN,
    });
    const capsule = preparePhysicalShapeGjkSupport({
      kind: "capsule",
      id: "capsule",
      material: "solid",
      radius: 0.1,
      halfLength: 0.4,
      transform: ORIGIN,
    });
    vector(box(ORIGIN)({ x: 1, y: 0, z: 0 }), { x: 0.5, y: 0.5, z: 0.5 });
    vector(capsule(ORIGIN)({ x: 1, y: 0, z: 0 }), { x: 0.1, y: 0.4, z: 0 });
  });

  it("supports a translated sphere at its surface along the axis", () => {
    const sphere = preparePhysicalShapeGjkSupport({
      kind: "sphere",
      id: "sphere",
      material: "solid",
      radius: 0.5,
      transform: ORIGIN,
    });
    const placed = sphere({ ...ORIGIN, position: { x: 0, y: -2, z: 0 } });
    vector(placed({ x: 0, y: 1, z: 0 }), { x: 0, y: -1.5, z: 0 });
  });
});

function vector(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const key of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[key] - expected[key]) <= 1e-12, `${key}: ${actual[key]}`);
}
