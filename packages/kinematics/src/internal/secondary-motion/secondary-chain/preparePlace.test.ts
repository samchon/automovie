import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { preparePlace } from "./preparePlace";

describe("preparePlace", () => {
  test("places a frame-space point at the frame's translation plus its scaled, rotated offset", () => {
    const place = preparePlace({ x: 0, y: 0, z: 1 });
    const frame = {
      translation: { x: 1, y: 2, z: 3 },
      rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      scale: { x: 1, y: 1, z: 2 },
    };
    // A quarter turn about +X takes (0, 0, 2) to (0, −2, 0).
    assert.ok(vclose(place(frame), { x: 1, y: 0, z: 3 }, 1e-15));
  });
});
