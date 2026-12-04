import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { PhysicalTolerance } from "../../../../test/src/features/internal/PhysicalTolerance";

export function test_engine_physics_physical_shape_nearest(): void {
  const still: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const half: number = 0.05;
  const shapes: IAutoMoviePhysicalShape[] = [
    {
      id: "sphere",
      material: "solid",
      transform: still,
      kind: "sphere",
      radius: half,
    },
    {
      id: "capsule",
      material: "solid",
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
          x: 1,
          y: 0,
          z: 0,
        })(90),
      },
      kind: "capsule",
      radius: half,
      halfLength: 0.2,
    },
    {
      id: "box",
      material: "solid",
      transform: still,
      kind: "box",
      halfExtents: { x: half, y: half, z: half },
    },
    {
      id: "hull",
      material: "solid",
      transform: still,
      kind: "hull",
      points: [-1, 1].flatMap((x: number): IAutoMovieVector3[] =>
        [-1, 1].flatMap((y: number): IAutoMovieVector3[] =>
          [-1, 1].map(
            (z: number): IAutoMovieVector3 => ({
              x: half * x,
              y: half * y,
              z: half * z,
            }),
          ),
        ),
      ),
    },
  ];
  const h: number = 0.3;
  const a: IAutoMovieVector3 = { x: -0.5, y: h, z: 0 };
  const b: IAutoMovieVector3 = { x: 0.5, y: h, z: 0 };
  const r0: number = 0.1;
  const r1: number = 0;
  const k: number = r1 - r0;
  function close(x: number, y: number): boolean {
    return Math.abs(x - y) <= PhysicalTolerance.ACCUMULATED;
  }

  // 1-2. The round shapes read the closed form about the origin, the flat
  // ones about their top face's edge nearer the wide end.
  const round: number = h * Math.sqrt(1 - k * k) - r0 - k * 0.5 - half;
  const flat: number =
    (h - half) * Math.sqrt(1 - k * k) - r0 - k * (0.5 - half);
  const at: number = 0.5 + (k * h) / Math.sqrt(1 - k * k);
  for (const shape of shapes) {
    const falling = AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape, [
      r0,
      r1,
    ]);
    const read: IAutoMoviePhysicalShapeNearest.IResult =
      falling(still, a, b);
    const expected: number =
      shape.kind === "sphere" || shape.kind === "capsule" ? round : flat;
    assert.ok(
      close(read.distance, expected),
      `${shape.kind}: a falling taper reads ${expected} m (${read.distance})`,
    );
    if (shape.kind === "sphere")
      assert.ok(
        Math.abs(read.at.x - (a.x + at)) <= PhysicalTolerance.CONVERGED,
        `sphere: the nearest segment point is the closed form's (${read.at.x})`,
      );
  }

  // 3. One radius on both ends is the bare segment less that radius.
  for (const shape of shapes) {
    const bare: number = AutoMovieEnginePhysics.preparePhysicalShapeNearest(
      shape,
    )(still, a, b).distance;
    const widened: number = AutoMovieEnginePhysics.preparePhysicalShapeNearest(
      shape,
      [0.04, 0.04],
    )(still, a, b).distance;
    assert.ok(
      close(widened, bare - 0.04),
      `${shape.kind}: a constant taper is the bare distance less it (${bare}, ${widened})`,
    );
  }
}
