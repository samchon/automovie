import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readNormalizedQuaternionScalars } from "./readNormalizedQuaternionScalars";

const collect = (x: number, y: number, z: number, w: number, context: string) => [
  x,
  y,
  z,
  w,
  context,
];

describe("readNormalizedQuaternionScalars", () => {
  test("hands unit scalars and the context to the reader", () => {
    // The squared length of (2, 2, 2, 2) is 16, so each scalar becomes 1/2.
    assert.deepEqual(readNormalizedQuaternionScalars(2, 2, 2, 2, collect, "c"), [
      0.5,
      0.5,
      0.5,
      0.5,
      "c",
    ]);
  });

  test("reads zero as the identity", () => {
    assert.deepEqual(readNormalizedQuaternionScalars(0, 0, 0, 0, collect, "c"), [0, 0, 0, 1, "c"]);
  });

  test("rescales scalars whose squares overflow", () => {
    assert.deepEqual(
      readNormalizedQuaternionScalars(2 ** 600, 0, 0, 2 ** 600, collect, "c"),
      [1 / Math.SQRT2, 0, 0, 1 / Math.SQRT2, "c"],
    );
  });

  test("rescales scalars whose squares underflow", () => {
    assert.deepEqual(readNormalizedQuaternionScalars(0, 0, -(2 ** -600), 0, collect, "c"), [
      0,
      0,
      -1,
      0,
      "c",
    ]);
  });
});
