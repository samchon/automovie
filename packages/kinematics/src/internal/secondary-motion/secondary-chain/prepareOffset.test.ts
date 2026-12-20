import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareOffset } from "./prepareOffset";

describe("prepareOffset", () => {
  test("scales the local offset per axis before rotating it", () => {
    const offset = prepareOffset({ x: 1, y: 1, z: 0 });
    const frame = {
      translation: { x: 9, y: 9, z: 9 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      scale: { x: 2, y: 3, z: 1 },
    };
    // A quarter turn about +Y takes (2, 3, 0) to (0, 3, −2).
    assert.ok(vclose(offset(frame), { x: 0, y: 3, z: -2 }, 1e-15));
  });
});
