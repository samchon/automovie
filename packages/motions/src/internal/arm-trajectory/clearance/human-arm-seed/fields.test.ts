import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { fields } from "./fields";

describe("fields", () => {
  test("orders a record's own fields by code unit, whatever order they were written in", () => {
    assert.deepEqual(fields({ b: 2, a: 1, B: 3, aa: 4 }), [
      ["B", 3],
      ["a", 1],
      ["aa", 4],
      ["b", 2],
    ]);
  });

  test("reads the same entries from records written in different orders", () => {
    assert.deepEqual(fields({ x: 1, y: [2], z: undefined }), fields({ z: undefined, y: [2], x: 1 }));
  });

  test("leaves inherited fields out", () => {
    const record: object = Object.assign(Object.create({ inherited: 1 }), { own: 2 });
    assert.deepEqual(fields(record), [["own", 2]]);
  });
});
