import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineFilmTolerance, AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMoviePhysicalShapeSphere, IAutoMovieRigidTransform } from "@automovie/interface";

import { isOnHumanGroupSurface } from "./isOnHumanGroupSurface";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("isOnHumanGroupSurface", () => {
  test("admits a site within SITE tolerance with an outward-facing normal and rejects outside or inward sites", () => {
    const sphere: IAutoMoviePhysicalShapeSphere = {
      id: "ball",
      kind: "sphere",
      material: "flesh",
      radius: 0.1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    };
    const shape = AutoMovieEnginePhysics.prepareShapeContact(sphere);
    const pose: IAutoMovieRigidTransform = {
      position: { x: 1, y: 2, z: 3 },
      rotation: IDENTITY,
    };
    const tol: number = AutoMovieEngineFilmTolerance.SITE;

    // On the +X pole, outward normal (+1, 0, 0).
    assert.equal(
      isOnHumanGroupSurface(
        { point: { x: 1.1, y: 2, z: 3 }, normal: { x: 1, y: 0, z: 0 } },
        pose,
        shape,
      ),
      true,
    );
    // Just inside tolerance outside the sphere.
    assert.equal(
      isOnHumanGroupSurface(
        { point: { x: 1.1 + tol - 1e-4, y: 2, z: 3 }, normal: { x: 1, y: 0, z: 0 } },
        pose,
        shape,
      ),
      true,
    );
    // Just beyond tolerance outside the sphere.
    assert.equal(
      isOnHumanGroupSurface(
        { point: { x: 1.1 + tol + 1e-4, y: 2, z: 3 }, normal: { x: 1, y: 0, z: 0 } },
        pose,
        shape,
      ),
      false,
    );
    // Opposite (inward) normal at the surface.
    assert.equal(
      isOnHumanGroupSurface(
        { point: { x: 1.1, y: 2, z: 3 }, normal: { x: -1, y: 0, z: 0 } },
        pose,
        shape,
      ),
      false,
    );
    // Tangent normal (dot === 0).
    assert.equal(
      isOnHumanGroupSurface(
        { point: { x: 1.1, y: 2, z: 3 }, normal: { x: 0, y: 1, z: 0 } },
        pose,
        shape,
      ),
      false,
    );
  });
});
