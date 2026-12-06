import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureDoubledPlanarArea } from "./measureDoubledPlanarArea";

describe("measureDoubledPlanarArea", () => {
  test("doubles a square's area without halving", () => {
    assert.equal(
      measureDoubledPlanarArea([
        { x: -1, y: -1 },
        { x: 1, y: -1 },
        { x: 1, y: 1 },
        { x: -1, y: 1 },
      ]),
      8,
    );
  });

  test("keeps an odd doubled area exact", () => {
    // The triangle (0, 0), (1, 0), (0, 1) has area 1/2.
    assert.equal(
      measureDoubledPlanarArea([
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
      ]),
      1,
    );
  });
});
