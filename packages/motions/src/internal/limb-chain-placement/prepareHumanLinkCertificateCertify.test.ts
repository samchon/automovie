import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanLinkCertificateCertify } from "./prepareHumanLinkCertificateCertify";

/** Rounding of a sphere pair's distance, metres. */
const ROUNDING: number = 1e-12;

function at(position: IAutoMovieVector3): IAutoMovieRigidTransform {
  return { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

function solid(radius: number, x: number): AutoMovieEnginePhysicsGjkTypes.ISolid {
  const sphere: IAutoMoviePhysicalShape = {
    id: "s",
    material: "skin",
    kind: "sphere",
    radius,
    transform: at({ x: 0, y: 0, z: 0 }),
  };
  return AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(sphere)(at({ x, y: 0, z: 0 }));
}

// Two spheres' signed distance is their centres' less their radii, which GJK
// reads exactly on point cores (legacy test_motions_posture_link_certificate 1).
describe("prepareHumanLinkCertificateCertify", () => {
  const shape = solid(0.2, 1);

  test("is the least distance from the segment's solids to the shape less the offset", () => {
    // 1 - 0.1 - 0.2 - 0.05.
    assert.ok(Math.abs(prepareHumanLinkCertificateCertify(0.05)([solid(0.1, 0)], shape, -Infinity) - 0.65) <= ROUNDING);
    // The nearer solid at 0.5: 0.5 - 0.1 - 0.2 - 0.05.
    assert.ok(
      Math.abs(
        prepareHumanLinkCertificateCertify(0.05)([solid(0.1, 0), solid(0.1, 0.5)], shape, -Infinity) - 0.15,
      ) <= ROUNDING,
    );
  });

  test("handles empty solids, caches GJK readers across identical floors, distinguishes -0 vs +0 and short-circuits past floor", () => {
    const certify = prepareHumanLinkCertificateCertify(0.05);
    const far = solid(0.1, 0); // clearance = 0.65
    const near = solid(0.1, 0.5); // clearance = 0.15

    assert.equal(certify([], shape, -Infinity), Infinity);
    assert.equal(certify([], shape, 0), Infinity);

    // Switch floors (-Infinity -> 0.5 -> -0 -> +0 -> 0.5 -> -Infinity) and check bit-exact consistency.
    const refFull: number = certify([far, near], shape, -Infinity);
    const refZeroPos: number = certify([far], shape, 0);
    const refZeroNeg: number = certify([far], shape, -0);
    assert.ok(Math.abs(refFull - 0.15) <= ROUNDING);
    assert.ok(Math.abs(refZeroPos - 0.65) <= ROUNDING);
    assert.ok(Math.abs(refZeroNeg - 0.65) <= ROUNDING);

    // Repeating same floor hits cached GJK reader and matches bit-identically.
    assert.ok(Object.is(certify([far], shape, 0), refZeroPos));
    assert.ok(Object.is(certify([far, near], shape, -Infinity), refFull));

    // Work-count guard: when solid[0] already violates floor (0.15 < 0.3), solid[1] is never read.
    let secondReads: number = 0;
    const guardedSolids: AutoMovieEnginePhysicsGjkTypes.ISolid[] = [near];
    Object.defineProperty(guardedSolids, 1, {
      enumerable: true,
      get(): AutoMovieEnginePhysicsGjkTypes.ISolid {
        secondReads++;
        return far;
      },
    });
    guardedSolids.length = 2;

    const stopped: number = certify(guardedSolids, shape, 0.3);
    assert.ok(stopped < 0.3);
    assert.equal(secondReads, 0);

    // Lowering the floor below 0.15 forces visiting solid[1].
    const fullCheck: number = certify(guardedSolids, shape, 0.1);
    assert.ok(Math.abs(fullCheck - 0.15) <= ROUNDING);
    assert.equal(secondReads, 1);
  });
});
