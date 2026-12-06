import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { readNormalizedQuaternion } from "./readNormalizedQuaternion";

const collect = (
  x: number,
  y: number,
  z: number,
  w: number,
  raw: IAutoMovieQuaternion,
  context: string,
) => ({ scalars: [x, y, z, w], raw, context });

describe("readNormalizedQuaternion", () => {
  test("hands unit scalars, the raw record and the context to the reader", () => {
    const q: IAutoMovieQuaternion = { x: 2, y: 2, z: 2, w: 2 };
    const read = readNormalizedQuaternion(q, collect, "c");
    assert.deepEqual(read.scalars, [0.5, 0.5, 0.5, 0.5]);
    assert.equal(read.raw, q);
    assert.equal(read.context, "c");
  });

  test("reads zero as the identity", () => {
    assert.deepEqual(
      readNormalizedQuaternion({ x: 0, y: 0, z: 0, w: 0 }, collect, "c").scalars,
      [0, 0, 0, 1],
    );
  });

  test("rescales a quaternion whose squares overflow", () => {
    const q: IAutoMovieQuaternion = { x: 2 ** 600, y: 0, z: 0, w: 2 ** 600 };
    const read = readNormalizedQuaternion(q, collect, "c");
    assert.deepEqual(read.scalars, [1 / Math.SQRT2, 0, 0, 1 / Math.SQRT2]);
    assert.equal(read.raw, q);
  });

  test("rescales a quaternion whose squares underflow", () => {
    assert.deepEqual(
      readNormalizedQuaternion({ x: 0, y: 2 ** -600, z: 0, w: 0 }, collect, "c").scalars,
      [0, 1, 0, 0],
    );
  });
});
