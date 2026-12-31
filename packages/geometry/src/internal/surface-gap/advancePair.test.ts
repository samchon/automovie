import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { advanceSurface } from "./advanceSurface";
import { createSurfaceGapWorkspace } from "./createSurfaceGapWorkspace";
import { prepareSurfaceGap } from "./prepareSurfaceGap";

describe("advancePair witness consistency", (): void => {
  test("updates contact witness points when advancing within the still tolerance", (): void => {
    const sphere: IAutoMovieRigSolid = {
      id: "ball",
      material: "wood",
      kind: "sphere",
      radius: 1,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const bodyA = prepareSurfaceGap(sphere);
    const bodyB = prepareSurfaceGap(sphere);
    assert.ok(bodyA.success && bodyB.success);
    const work = createSurfaceGapWorkspace([bodyA.value, bodyB.value]);
    // Sphere A at (0, 0, 0), sphere B at (2.05, 0, 0): initial gap is 0.05 m along +X.
    // With still = 0.1 > 0.05, advancePair takes the `more <= still` exit with more = 0.05 > 0.
    work.placed.set([0, 0, 0, 0, 0, 0, 1, 2.05, 0, 0, 0, 0, 0, 1]);
    work.course.set([1, 0, 0]);

    const ahead: number = advanceSurface(bodyA.value, bodyB.value, 1, 0, 0.1, work);
    assert.ok(Math.abs(ahead - 0.05) <= 1e-12, `expected ahead 0.05, got ${ahead}`);
    // Witness at the advanced pose must satisfy pointB - pointA = distance * normal
    // and place pointA at x = 1.05 (moved by ahead = 0.05 from 1.0).
    const reconstructed = AutoMovieGeometryVector3.add(
      work.best.pointA,
      AutoMovieGeometryVector3.scale(work.best.normal, work.best.distance),
    );
    assert.ok(
      AutoMovieGeometryVector3.distance(reconstructed, work.best.pointB) <= 1e-12,
      `inconsistent witness: pointA=${JSON.stringify(work.best.pointA)}, pointB=${JSON.stringify(work.best.pointB)}, distance=${work.best.distance}, normal=${JSON.stringify(work.best.normal)}`,
    );
    assert.ok(
      Math.abs(work.best.pointA.x - 1.05) <= 1e-12,
      `expected moved pointA.x = 1.05, got ${work.best.pointA.x}`,
    );
  });
});
