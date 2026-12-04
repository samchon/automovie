import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * Verify the placed polyhedral cores and the rounded radius read by GJK.
 *
 * Scenarios:
 *
 * 1. A translated and turned box shares its eight world corners with the same hull
 *    written as points in the shape's frame.
 * 2. The same placed sphere core reaches zero at touching and becomes negative
 *    when the two spheres strictly overlap.
 */
export function test_engine_physics_placed_convex_core(): void {
  const identity: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.identity();
  const parent: IAutoMovieRigidTransform = {
    position: { x: 3, y: 4, z: 5 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 0,
      y: 1,
      z: 0,
    })(90),
  };
  const box: IAutoMoviePhysicalShape = {
    id: "box",
    material: "fixture",
    kind: "box",
    halfExtents: { x: 0.5, y: 0.25, z: 0.2 },
    transform: {
      position: { x: 1, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
        x: 0,
        y: 0,
        z: 1,
      })(90),
    },
  };
  const points: IAutoMovieVector3[] = [];
  const expected: IAutoMovieVector3[] = [];
  for (const x of [-0.5, 0.5])
    for (const y of [-0.25, 0.25])
      for (const z of [-0.2, 0.2]) {
        points.push({ x, y, z });
        expected.push({ x: 3 + z, y: 4 + x, z: 4 + y });
      }
  const hull: IAutoMoviePhysicalShape = {
    id: "hull",
    material: box.material,
    kind: "hull",
    points,
    transform: box.transform,
  };
  for (const shape of [box, hull]) {
    const place = AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape);
    const core: ReturnType<typeof place> = place(parent);
    assert.ok(
      core.radius === 0 &&
    core.points.length === expected.length &&
    core.points.every((point, index): boolean => vclose(point, expected[index]!, 1e-10)),
      "the two composed rotations preserve the authored corners",
    );
  }
  const sphere: IAutoMoviePhysicalShape = {
    id: "sphere",
    material: "fixture",
    kind: "sphere",
    radius: 0.25,
    transform: { position: { x: 0.1, y: 0, z: 0 }, rotation: identity },
  };
  const prepareSphere =
    AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(sphere);
  const left: ReturnType<typeof prepareSphere> = prepareSphere(at(0));
  const read = AutoMovieEnginePhysics.preparePhysicalShapeGjk();
  for (const [x, expected] of [
    [0.5, 0],
    [0.49, -0.01],
  ] as const) {
    const right: ReturnType<typeof prepareSphere> = prepareSphere(at(x));
    const measured: ReturnType<typeof read> = read(left, right);
    assert.ok(
      nclose(measured.upper, expected, 1e-10),
      "the sphere radius contributes to the signed separation",
    );
  }

  function at(x: number): IAutoMovieRigidTransform {
    return { position: { x, y: 0, z: 0 }, rotation: identity };
  }
}
