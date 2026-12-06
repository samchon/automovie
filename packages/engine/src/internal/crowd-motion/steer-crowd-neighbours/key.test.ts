import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { key } from "./key";

describe("key", () => {
  test("gives distinct cells distinct keys, negative coordinates included", () => {
    const keys = new Set<number>();
    for (let ix: number = -3; ix <= 3; ++ix) for (let iz: number = -3; iz <= 3; ++iz) keys.add(key(ix, iz));
    assert.equal(keys.size, 49);
  });

  test("orders cells by x, then z, and stays an exact integer far from the origin", () => {
    assert.ok(key(0, 5) < key(1, -5));
    assert.ok(key(2, -1) < key(2, 0));
    const far: number = key(1 << 19, (1 << 19) - 1);
    assert.ok(Number.isSafeInteger(far));
    assert.notEqual(far, key((1 << 19) - 1, 1 << 19));
  });
});
