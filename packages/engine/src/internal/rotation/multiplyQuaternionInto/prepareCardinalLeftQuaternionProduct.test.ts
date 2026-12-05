import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareCardinalLeftQuaternionProduct } from "./prepareCardinalLeftQuaternionProduct";

const dense: IAutoMovieQuaternion = { x: 1, y: 2, z: 3, w: 4 };
const right: IAutoMovieQuaternion = { x: 5, y: 6, z: 7, w: 8 };

describe("prepareCardinalLeftQuaternionProduct", () => {
  test("applies the cardinal product and falls back for a dense left operand", () => {
    const read = prepareCardinalLeftQuaternionProduct({ x: 1, y: 0, z: 0 });
    const cardinal = { ...dense, y: 0, z: 0 };
    assert.deepEqual(read(cardinal, right, visit, "cardinal"), {
      values: [28, 17, 34, 27],
      context: "cardinal",
    });
    assert.deepEqual(read(dense, right, visit, "fallback"), {
      values: [24, 48, 48, -6],
      context: "fallback",
    });
  });

  test("applies the dense Hamilton product for oblique and zero axes", () => {
    for (const axis of [{ x: 1, y: 2, z: 3 }, { x: 0, y: 0, z: 0 }]) {
      const read = prepareCardinalLeftQuaternionProduct(axis);
      assert.deepEqual(read(dense, right, visit, "dense"), {
        values: [24, 48, 48, -6],
        context: "dense",
      });
    }
  });
});

interface IRead {
  values: readonly [number, number, number, number];
  context: string;
}

function visit(x: number, y: number, z: number, w: number, context: string): IRead {
  return { values: [x, y, z, w], context };
}
