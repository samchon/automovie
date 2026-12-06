import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readIndexedClothPoint } from "./readIndexedClothPoint";

describe("readIndexedClothPoint", () => {
  test("reads the packed xyz triple of one particle", () => {
    const values = new Float64Array([0, 1, 2, 3.5, -4, 5.25]);
    assert.deepEqual(readIndexedClothPoint(values, 0), { x: 0, y: 1, z: 2 });
    assert.deepEqual(readIndexedClothPoint(values, 1), { x: 3.5, y: -4, z: 5.25 });
  });
});
