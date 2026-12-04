import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { PhysicalTolerance } from "../../../../test/src/features/internal/PhysicalTolerance";
import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

export function test_engine_physics_physical_shape_surface(): void {
  const pose: IAutoMovieRigidTransform = {
    position: { x: 1, y: 2, z: 3 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      55,
    ),
  };
  const transform: IAutoMovieRigidTransform = {
    position: { x: 0.1, y: -0.2, z: 0.3 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
      35,
    ),
  };
  const cases: readonly [
    IAutoMoviePhysicalShape,
    IAutoMovieVector3,
    IAutoMovieVector3,
  ][] = [
    [
      {
        id: "sphere",
        material: "solid",
        kind: "sphere",
        radius: 0.1,
        transform,
      },
      { x: 0.1, y: 0, z: 0 },
      { x: 1 / 30, y: 1 / 15, z: 1 / 15 },
    ],
    [
      {
        id: "capsule",
        material: "solid",
        kind: "capsule",
        radius: 0.1,
        halfLength: 0.3,
        transform,
      },
      { x: 0.1, y: 0, z: 0 },
      { x: 1 / 30, y: 11 / 30, z: 1 / 15 },
    ],
    [
      {
        id: "box",
        material: "solid",
        kind: "box",
        halfExtents: { x: 0.2, y: 0.3, z: 0.4 },
        transform,
      },
      { x: 0.2, y: 0, z: 0 },
      { x: 0.2, y: 0.3, z: 0.4 },
    ],
  ];
  const tolerance: number = PhysicalTolerance.ROUNDING;
  for (const [shape, straight, diagonal] of cases) {
    const anchorAt = AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor(
      shape,
    );
    const nearest = AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape);
    for (const [direction, witness] of [
      [{ x: 1, y: 0, z: 0 }, straight],
      [{ x: 1 / 3, y: 2 / 3, z: 2 / 3 }, diagonal],
    ] as const) {
      const boneNormal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        transform.rotation,
        direction,
      );
      const worldNormal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        pose.rotation,
        boneNormal,
      );
      const worldPoint: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        pose.position,
        AutoMovieEngineQuaternion.rotateVector(
          pose.rotation,
          AutoMovieEngineVector3.add(
            transform.position,
            AutoMovieEngineQuaternion.rotateVector(transform.rotation, witness),
          ),
        ),
      );
      const anchor: ReturnType<typeof anchorAt> = anchorAt(pose, boneNormal);
      const probe: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        anchor.point,
        anchor.normal,
        0.01,
      );
      const projected: ReturnType<typeof nearest> = nearest(pose, probe, probe);
      assert.ok(
        vclose(anchor.point, worldPoint, tolerance) &&
    vclose(anchor.normal, worldNormal, tolerance) &&
    nclose(projected.distance, 0.01, tolerance) &&
    vclose(projected.point, worldPoint, tolerance),
        `${shape.kind} selects its world witness along ${JSON.stringify(direction)}`,
      );
    }
  }
}
