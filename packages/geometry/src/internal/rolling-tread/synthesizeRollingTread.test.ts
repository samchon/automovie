import type {
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryRollingTreadOperations } from "../../index";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.identity(),
};

describe("AutoMovieGeometryRollingTreadOperations", (): void => {
  test("a nonpositive radius cannot produce a tread or justify a span measurement", (): void => {
    let measured: number = 0;
    const solid: IAutoMovieRigSolid = {
      kind: "box", id: "hub", material: "rubber", transform: STILL,
      get halfExtents(): IAutoMovieVector3 {
        ++measured;
        return { x: 0.1, y: 0.2, z: 0.2 };
      },
    };
    const results: (AutoMovieGeometryRollingTreadOperations.IRollingTread | null)[] = [0, -0.1].map(
      (radius: number): AutoMovieGeometryRollingTreadOperations.IRollingTread | null => AutoMovieGeometryRollingTreadOperations.synthesizeRollingTread({
        id: "hub#tread", material: solid.material, solids: [solid], axis: { x: 1, y: 0, z: 0 }, radius,
      }),
    );
    assert.deepEqual(results, [null, null]);
    assert.equal(measured, 0);
  });

  test("synthesizeRollingTread builds an axis-aligned cylinder spanning the wheel solids", (): void => {
    const solids: readonly IAutoMovieRigSolid[] = [
      {
        kind: "box",
        id: "hub",
        material: "rubber",
        transform: { position: { x: 0, y: 0, z: 0.1 }, rotation: STILL.rotation },
        halfExtents: { x: 0.25, y: 0.25, z: 0.08 },
      },
    ];
    const axis: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const tread = AutoMovieGeometryRollingTreadOperations.synthesizeRollingTread({
      id: "wheel#tread",
      material: "rubber",
      solids,
      axis,
      radius: 0.3,
    });
    assert.ok(tread !== null);
    assert.equal(tread.solid.kind, "cylinder");
    assert.equal(tread.solid.radius, 0.3);
    assert.ok(Math.abs(tread.solid.halfLength - 0.08) < 1e-12);
    assert.ok(Math.abs(tread.solid.transform.position.z - 0.1) < 1e-12);

    const cylAxis: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      tread.solid.transform.rotation,
      { x: 0, y: 1, z: 0 },
    );
    assert.ok(Math.abs(cylAxis.z - 1) < 1e-12);

    const rollAxis: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      tread.siteRotation,
      { x: 1, y: 0, z: 0 },
    );
    assert.ok(Math.abs(rollAxis.z - 1) < 1e-12);
  });

  test("solidsSpanAlongAxis returns null when no convex physical solids exist", (): void => {
    assert.equal(
      AutoMovieGeometryRollingTreadOperations.solidsSpanAlongAxis(
        [
          {
            kind: "cylinder",
            id: "existing",
            material: "rubber",
            transform: STILL,
            radius: 0.3,
            halfLength: 0.1,
          },
        ],
        { x: 1, y: 0, z: 0 },
      ),
      null,
    );
  });
});
