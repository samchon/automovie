
import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { seat } from "./seat";

describe("seat", () => {
  test("rests on the place's own normal, unit length, where no segment of the bone is placed", () => {
    assert.ok(
      vclose(
        seat({ point: { x: 1, y: 2, z: 3 }, normal: { x: 0, y: 3, z: 4 } }, undefined),
        { x: 0, y: 0.6, z: 0.8 },
        1e-12,
      ),
    );
  });
});
