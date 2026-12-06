import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { object } from "./object";

describe("object", () => {
  test("returns plain and null-prototype records", () => {
    const plain = { a: 1 };
    assert.equal(object(plain, "p"), plain);
    const bare = Object.create(null) as object;
    assert.equal(object(bare, "p"), bare);
  });
  test("refuses null, primitives, arrays and class instances", () => {
    for (const value of [null, 1, "s", [], new Date(0)])
      assert.throws(() => object(value, "take"), { message: "take-schema: take expected an object" });
  });
});
