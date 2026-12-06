import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalShapeSurfaceAnchor } from "./preparePhysicalShapeSurfaceAnchor";

const H = Math.SQRT1_2;
const TURN_Y: IAutoMovieQuaternion = { x: 0, y: H, z: 0, w: H };
const TURN_Z: IAutoMovieQuaternion = { x: 0, y: 0, z: H, w: H };

describe("preparePhysicalShapeSurfaceAnchor", () => {
  it("finds authored axial and diagonal surface points through both rotations", () => {
    const local: IAutoMovieRigidTransform = { position: point(1, 2, 3), rotation: TURN_Z };
    const parent: IAutoMovieRigidTransform = { position: point(3, 4, 5), rotation: TURN_Y };
    // Expected points are the shapes' analytic support points, rotated by hand.
    const cases: readonly [IAutoMoviePhysicalShape, IAutoMovieVector3, IAutoMovieVector3][] = [
      [
        { kind: "sphere", id: "s", material: "solid", radius: 3, transform: local },
        point(6, 9, 4),
        point(8, 7, 6),
      ],
      [
        { kind: "capsule", id: "c", material: "solid", radius: 3, halfLength: 4, transform: local },
        point(6, 9, 4),
        point(8, 7, 10),
      ],
      [
        { kind: "box", id: "b", material: "solid", halfExtents: point(2, 3, 4), transform: local },
        point(6, 8, 4),
        point(10, 8, 7),
      ],
    ];
    for (const [shape, axial, diagonal] of cases) {
      const anchor = preparePhysicalShapeSurfaceAnchor(shape);
      for (const [direction, surface, normal] of [
        [point(0, 1), axial, point(0, 1)],
        [point(-2 / 3, 1 / 3, 2 / 3), diagonal, point(2 / 3, 1 / 3, 2 / 3)],
      ] as const) {
        const witness = anchor(parent, direction);
        vector(witness.point, surface);
        vector(witness.normal, normal);
      }
    }
  });
});

function point(x = 0, y = 0, z = 0): IAutoMovieVector3 {
  return { x, y, z };
}

function vector(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const key of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[key] - expected[key]) <= 1e-12, `${key}: ${actual[key]} vs ${expected[key]}`);
}
