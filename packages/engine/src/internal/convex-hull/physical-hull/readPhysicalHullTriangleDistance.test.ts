import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { createPhysicalHullTriangle } from "./createPhysicalHullTriangle";
import { readPhysicalHullTriangleDistance } from "./readPhysicalHullTriangleDistance";

describe("readPhysicalHullTriangleDistance", () => {
  // The plane z = 2 with normal +z.
  const face = createPhysicalHullTriangle(
    [
      { x: 0, y: 0, z: 2 },
      { x: 1, y: 0, z: 2 },
      { x: 0, y: 1, z: 2 },
    ],
    0,
    1,
    2,
  );

  test("is positive in front and negative behind", () => {
    assert.equal(readPhysicalHullTriangleDistance(face, { x: 7, y: -3, z: 5 }), 3);
    assert.equal(readPhysicalHullTriangleDistance(face, { x: 7, y: -3, z: 0 }), -2);
  });
});
