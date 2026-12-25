import type { IAutoMovieRoutePlan } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryRoutePlan } from "./AutoMovieGeometryRoutePlan";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

const GROUND_ITEM = {
  id: "deck",
  entryId: "deck",
  partId: null,
  anchored: true,
  material: null,
  frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
  bounds: { min: { x: -6, y: -1, z: -6 }, max: { x: 6, y: 1, z: 6 } },
  geometry: {
    kind: "ground" as const,
    spaceId: "deck",
    surfaceId: "deck",
    key: "deck",
    rule: { kind: "constant" as const, value: 0 },
    holes: [],
    boundary: [
      { x: -6, z: -6 },
      { x: -6, z: 6 },
      { x: 6, z: 6 },
      { x: 6, z: -6 },
    ],
  },
};

describe("AutoMovieGeometryRoutePlan", (): void => {
  test("plans routes for unrelated shapes, sizes, and headings and refuses invalid requests with null", (): void => {
    const spherePlan = AutoMovieGeometryRoutePlan.plan({
      scene: [GROUND_ITEM],
      body: {
        shapes: [
          {
            id: "orb",
            material: "",
            kind: "sphere",
            radius: 0.25,
            transform: { position: { x: 0, y: 0.3, z: 0 }, rotation: IDENTITY },
          },
        ],
        contacts: [{ x: 0, z: 0 }],
        turning: { radius: 0.8, courses: [0] },
        slope: 0.5,
        step: 0.2,
        gap: 0.5,
      },
      from: { position: { x: -2, y: 0, z: 0 } },
      to: { position: { x: 2, y: 0, z: 0 } },
      spacing: 0.5,
      most: 2_000,
    });
    assert.ok(spherePlan.success);
    assert.ok(spherePlan.value.pieces.length >= 1 && spherePlan.value.length >= 3.9);

    const boxPlan = AutoMovieGeometryRoutePlan.plan({
      scene: [GROUND_ITEM],
      body: {
        shapes: [
          {
            id: "sled",
            material: "",
            kind: "box",
            halfExtents: { x: 0.35, y: 0.2, z: 0.5 },
            transform: { position: { x: 0, y: 0.25, z: 0 }, rotation: IDENTITY },
          },
        ],
        contacts: [
          { x: -0.25, z: -0.35 },
          { x: 0.25, z: -0.35 },
          { x: -0.25, z: 0.35 },
          { x: 0.25, z: 0.35 },
        ],
        turning: { radius: 1.5, courses: [0] },
        slope: 0.4,
        step: 0.15,
        gap: 0.3,
      },
      from: { position: { x: 0, y: 0, z: -2 } },
      to: { position: { x: 0, y: 0, z: 2 } },
      spacing: 0.5,
      most: 2_000,
    });
    assert.ok(boxPlan.success);
    assert.ok(boxPlan.value.pieces.length >= 1 && boxPlan.value.length >= 3.9);

    // Invalid spacing and empty shapes return null with constraint errors.
    const invalid = AutoMovieGeometryRoutePlan.plan({
      scene: [GROUND_ITEM],
      body: {
        shapes: [],
        contacts: [],
        turning: { radius: 1, courses: [90] },
        slope: 0.5,
        step: 0.2,
        gap: 0.5,
      },
      from: { position: { x: 0, y: 0, z: -1 } },
      to: { position: { x: 0, y: 0, z: 1 } },
      spacing: 0,
      most: 100,
    } satisfies IAutoMovieRoutePlan.IProps);
    assert.equal(invalid.success, false);
    assert.equal(invalid.value, null);
    assert.ok(invalid.errors.length >= 3);
  });
});
