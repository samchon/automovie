import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { measurePlanarArea } from "./measurePlanarArea";

describe("measurePlanarArea", () => {
  test("measures a counter-clockwise right triangle", () => {
    assert.equal(
      measurePlanarArea([
        { x: 0, y: 0 },
        { x: 4, y: 0 },
        { x: 0, y: 3 },
      ]),
      6,
    );
  });

  test("signs a clockwise ring negative", () => {
    assert.equal(
      measurePlanarArea([
        { x: 0, y: 0 },
        { x: 0, y: 2 },
        { x: 2, y: 2 },
        { x: 2, y: 0 },
      ]),
      -4,
    );
  });
});
