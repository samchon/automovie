import assert from "node:assert/strict";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryPhysicalShapeRay as ShapeRay } from "./AutoMovieGeometryPhysicalShapeRay";

const IDENTITY_POSE: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.identity(),
};

describe("AutoMovieGeometryPhysicalShapeRay", (): void => {
  test("prepare hits and misses sphere, box, capsule and hull across poses and scales", (): void => {
    const turnY = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    for (const scale of [1e-2, 1, 100]) {
      const pose: IAutoMovieRigidTransform = {
        position: { x: 3 * scale, y: 0, z: 0 },
        rotation: turnY,
      };
      const shapes: readonly IAutoMoviePhysicalShape[] = [
        {
          id: "sphere",
          material: "solid",
          transform: IDENTITY_POSE,
          kind: "sphere",
          radius: scale,
        },
        {
          id: "box",
          material: "solid",
          transform: IDENTITY_POSE,
          kind: "box",
          halfExtents: { x: scale, y: scale, z: scale },
        },
        {
          id: "capsule",
          material: "solid",
          transform: IDENTITY_POSE,
          kind: "capsule",
          radius: scale,
          halfLength: scale,
        },
        {
          id: "hull",
          material: "solid",
          transform: IDENTITY_POSE,
          kind: "hull",
          points: [-1, 1].flatMap((x: number) =>
            [-1, 1].flatMap((y: number) =>
              [-1, 1].map((z: number): IAutoMovieVector3 => ({
                x: x * scale,
                y: y * scale,
                z: z * scale,
              })),
            ),
          ),
        },
      ];

      for (const shape of shapes) {
        const cast: ShapeRay.Cast = ShapeRay.prepare(shape)(pose);
        const hit = cast({ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, 5 * scale);
        assert.ok(hit !== undefined, `${shape.kind} should hit`);
        assert.ok(Math.abs(hit.distance - 2 * scale) <= 1e-9 * scale);
        assert.ok(Math.abs(hit.normal.x + 1) <= 1e-9);

        const inside = cast({ x: 3 * scale, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, scale);
        assert.ok(inside !== undefined && inside.distance === 0);

        const missReach = cast({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, scale);
        assert.equal(missReach, undefined);
        const missSide = cast({ x: 0, y: 5 * scale, z: 0 }, { x: 1, y: 0, z: 0 }, 10 * scale);
        assert.equal(missSide, undefined);
      }
    }
  });

  test("prepareCylinder hits barrel and flat caps across arbitrary cylinder axes and misses outside", (): void => {
    const vertical: ShapeRay.Cast = ShapeRay.prepareCylinder({
      from: { x: 0, y: -2, z: 0 },
      to: { x: 0, y: 2, z: 0 },
      radius: 1,
    });
    const barrel = vertical({ x: -5, y: 0.5, z: 0 }, { x: 1, y: 0, z: 0 }, 10);
    assert.ok(barrel !== undefined);
    assert.ok(Math.abs(barrel.distance - 4) <= 1e-12);
    assert.ok(Math.abs(barrel.normal.x + 1) <= 1e-12);

    const cap = vertical({ x: 0.25, y: 5, z: 0 }, { x: 0, y: -1, z: 0 }, 10);
    assert.ok(cap !== undefined);
    assert.ok(Math.abs(cap.distance - 3) <= 1e-12);
    assert.ok(Math.abs(cap.normal.y - 1) <= 1e-12);

    assert.equal(vertical({ x: 2, y: 5, z: 0 }, { x: 0, y: -1, z: 0 }, 10), undefined);

    const oblique: ShapeRay.Cast = ShapeRay.prepareCylinder({
      from: { x: -3, y: -4, z: 0 },
      to: { x: 3, y: 4, z: 0 },
      radius: 2,
    });
    const obliqueHit = oblique({ x: 0, y: 0, z: 7 }, { x: 0, y: 0, z: -1 }, 10);
    assert.ok(obliqueHit !== undefined);
    assert.ok(Math.abs(obliqueHit.distance - 5) <= 1e-12);
    assert.ok(Math.abs(obliqueHit.normal.z - 1) <= 1e-12);
  });

  test("cast sphere-traces an analytic SDF across scales, inside starts and misses", (): void => {
    for (const radius of [0.05, 1, 50]) {
      const centre: IAutoMovieVector3 = { x: 4 * radius, y: 0, z: 0 };
      const sdf = (p: IAutoMovieVector3): { distance: number } => {
        const dx: number = p.x - centre.x;
        const dy: number = p.y - centre.y;
        const dz: number = p.z - centre.z;
        return { distance: Math.sqrt(dx * dx + dy * dy + dz * dz) - radius };
      };
      const hit = ShapeRay.cast(
        sdf,
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        10 * radius,
        1e-9 * radius,
      );
      assert.ok(hit !== undefined);
      assert.ok(Math.abs(hit.point.x - 3 * radius) <= 1e-6 * radius);
      assert.ok(Math.abs(hit.normal.x + 1) <= 1e-6);

      const inside = ShapeRay.cast(
        sdf,
        centre,
        { x: 0, y: 1, z: 0 },
        radius,
        1e-9 * radius,
      );
      assert.ok(inside !== undefined);
      assert.equal(inside.sample.distance, -radius);

      const miss = ShapeRay.cast(
        sdf,
        { x: 0, y: 3 * radius, z: 0 },
        { x: 1, y: 0, z: 0 },
        10 * radius,
        1e-6 * radius,
      );
      assert.equal(miss, undefined);
    }
  });

  test("prepareSurface reads outermost shapes, reports volumeless shapes, accepts empty and refuses all-degenerate bodies", (): void => {
    const empty: ShapeRay.ISurface = ShapeRay.prepareSurface([]);
    assert.deepEqual(empty.without, []);
    assert.equal(empty.read({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), undefined);

    const flatHull: IAutoMoviePhysicalShape = {
      id: "flat",
      material: "solid",
      transform: IDENTITY_POSE,
      kind: "hull",
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
      ],
    };
    const inner: IAutoMoviePhysicalShape = {
      id: "inner",
      material: "solid",
      transform: IDENTITY_POSE,
      kind: "sphere",
      radius: 1,
    };
    const outer: IAutoMoviePhysicalShape = {
      id: "outer",
      material: "solid",
      transform: { position: { x: 3, y: 0, z: 0 }, rotation: IDENTITY_POSE.rotation },
      kind: "box",
      halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
    };

    const mixed: ShapeRay.ISurface = ShapeRay.prepareSurface([flatHull, inner, outer]);
    assert.equal(mixed.without.length, 1);
    assert.equal(mixed.without[0]!.shape, "flat");
    const hitX = mixed.read({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 });
    assert.ok(hitX !== undefined);
    assert.equal(hitX.shape, "outer");
    assert.ok(Math.abs(hitX.point.x - 3.5) <= 1e-12);
    const hitNegX = mixed.read({ x: 0, y: 0, z: 0 }, { x: -1, y: 0, z: 0 });
    assert.ok(hitNegX !== undefined);
    assert.equal(hitNegX.shape, "inner");
    assert.ok(Math.abs(hitNegX.point.x + 1) <= 1e-12);

    assert.throws(
      (): ShapeRay.ISurface => ShapeRay.prepareSurface([flatHull]),
      RangeError,
    );
  });
});
