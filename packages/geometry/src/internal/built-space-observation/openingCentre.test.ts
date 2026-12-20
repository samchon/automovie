import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltOpening,
} from "@automovie/interface";

import { openingCentre } from "./openingCentre";

const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;

const WALL: IAutoMovieBuiltBoundary = {
  id: "wall-1",
  kind: "wall",
  spaces: ["room-a"],
  elements: [],
  face: {
    origin: { x: 10, y: 0, z: 5 },
    rotation: prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
    outline: [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 3 },
      { x: 0, y: 3 },
    ],
    thickness: 0.2,
  },
};

describe("openingCentre", (): void => {
  test("places an opening void's hull midpoint or an uncut face's centroid into world space", (): void => {
    // Yaw +90° about +Y maps boundary local (x, y, 0) -> world (0, y, -x) added to origin (10, 0, 5)!
    // Cut door [1, 2] x [0, 2.2] has midpoint (1.5, 1.1) -> world (10, 1.1, 3.5).
    const cutDoor: IAutoMovieBuiltOpening = {
      id: "door-1",
      kind: "door",
      boundary: "wall-1",
      fill: null,
      profile: {
        outline: [
          { x: 1, y: 0 },
          { x: 2, y: 0 },
          { x: 2, y: 2.2 },
          { x: 1, y: 2.2 },
        ],
      },
    };
    const cutWorld = openingCentre(WALL, cutDoor)!;
    assert.ok(cutWorld !== null);
    assert.ok(Math.abs(cutWorld.x - 10) <= 1e-12);
    assert.ok(Math.abs(cutWorld.y - 1.1) <= 1e-12);
    assert.ok(Math.abs(cutWorld.z - 3.5) <= 1e-12);

    // Uncut opening without profile uses host face centroid (2, 1.5) -> world (10, 1.5, 3).
    const uncutWorld = openingCentre(WALL, {
      id: "passage",
      kind: "passage",
      boundary: "wall-1",
      fill: null,
    })!;
    assert.ok(Math.abs(uncutWorld.x - 10) <= 1e-12);
    assert.ok(Math.abs(uncutWorld.y - 1.5) <= 1e-12);
    assert.ok(Math.abs(uncutWorld.z - 3) <= 1e-12);
  });

  test("returns null when the host boundary declares no located face", (): void => {
    assert.equal(
      openingCentre(
        { id: "logical", kind: "threshold", spaces: ["a", "b"], elements: [] },
        { id: "o", kind: "passage", boundary: "logical", fill: null },
      ),
      null,
    );
  });
});
