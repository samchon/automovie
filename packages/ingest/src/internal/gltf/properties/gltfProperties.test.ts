import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { integerIndex } from "./integerIndex";
import { integerIndices } from "./integerIndices";
import { nonNegativeInteger } from "./nonNegativeInteger";
import { numericTuple } from "./numericTuple";
import { object } from "./object";
import { optionalArray } from "./optionalArray";
import { optionalObject } from "./optionalObject";
import { optionalStringArray } from "./optionalStringArray";
import { positiveInteger } from "./positiveInteger";
import { requiredArray } from "./requiredArray";
import { uniqueStrings } from "./uniqueStrings";
import { validNodeIndex } from "./validNodeIndex";

describe("glTF property admission", (): void => {
  test("distinguishes omitted containers from explicit values of the wrong shape", (): void => {
    assert.deepEqual(optionalArray(undefined, "nodes"), []);
    assert.deepEqual(optionalArray([{}], "nodes"), [{}]);
    assert.deepEqual(requiredArray([], "nodes"), []);
    assert.throws(() => optionalArray(null, "nodes"), /nodes must be an array/u);
    assert.throws(() => requiredArray(undefined, "nodes"), /nodes must be an array/u);

    assert.deepEqual(optionalObject(undefined, "asset"), {});
    assert.deepEqual(optionalObject({ version: "2.0" }, "asset"), { version: "2.0" });
    assert.deepEqual(object({ version: "2.0" }, "asset"), { version: "2.0" });
    assert.throws(() => optionalObject([], "asset"), /asset must be an object/u);
    assert.throws(() => object(null, "asset"), /asset must be an object/u);
  });

  test("admits byte offset zero, but requires strictly positive counts", (): void => {
    assert.doesNotThrow(() => nonNegativeInteger(0, "offset"));
    assert.doesNotThrow(() => positiveInteger(Number.MAX_SAFE_INTEGER, "count"));
    assert.throws(() => nonNegativeInteger(-1, "offset"), /offset.*non-negative/u);
    assert.throws(() => positiveInteger(0, "count"), /count.*positive/u);
    for (const value of ["1", 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      assert.throws(() => nonNegativeInteger(value, "offset"), /safe integer/u);
      assert.throws(() => positiveInteger(value, "count"), /safe integer/u);
    }
  });

  test("admits only present references within the inventory and names the first bad member", (): void => {
    assert.equal(validNodeIndex(0, 3), true);
    assert.equal(validNodeIndex(2, 3), true);
    for (const value of [-1, 3, 0.5, "2", undefined])
      assert.equal(validNodeIndex(value, 3), false);
    assert.equal(validNodeIndex(0, 0), false);
    assert.doesNotThrow(() => integerIndex(undefined, 3, "node"));
    assert.doesNotThrow(() => integerIndex(2, 3, "node", true));
    assert.throws(() => integerIndex(undefined, 3, "node", true), /node does not resolve/u);
    assert.doesNotThrow(() => integerIndices(undefined, 3, "children"));
    assert.doesNotThrow(() => integerIndices([2, 0], 3, "children"));
    assert.throws(() => integerIndices([0, 3, -1], 3, "children"), /children\[1\]/u);
  });

  test("copies the omitted fallback and supplied tuple separately and retains index diagnostics", (): void => {
    const fallback: number[] = [1, 2, 3];
    const authored: number[] = [-2, 4, 8];
    const absent: number[] = numericTuple(undefined, "scale", fallback);
    const present: number[] = numericTuple(authored, "scale", fallback);
    assert.deepEqual(absent, [1, 2, 3]);
    assert.deepEqual(present, [-2, 4, 8]);
    absent[0] = 5;
    present[0] = 6;
    assert.deepEqual(fallback, [1, 2, 3]);
    assert.deepEqual(authored, [-2, 4, 8]);
    assert.throws(() => numericTuple([1, 2], "scale", fallback), /scale.*exactly 3/u);
    assert.throws(() => numericTuple([1, "2", 3], "scale", fallback), /scale\[1\]/u);
  });

  test("retains exact extension spellings and sorts distinct strings by code unit", (): void => {
    const names: string[] = ["z", "A", "z", "ä", "a"];
    assert.deepEqual(optionalStringArray(undefined, "extensions"), []);
    assert.deepEqual(optionalStringArray([" EXT_test "], "extensions"), [" EXT_test "]);
    assert.throws(() => optionalStringArray(["EXT_test", "  "], "extensions"), /extensions\[1\].*non-blank/u);
    assert.throws(() => optionalStringArray([4], "extensions"), /extensions\[0\].*non-blank/u);
    assert.deepEqual(uniqueStrings(names), ["A", "a", "z", "ä"]);
    assert.deepEqual(names, ["z", "A", "z", "ä", "a"]);
  });
});
