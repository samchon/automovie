import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sameInputsRecord } from "./sameInputsRecord";

describe("sameInputsRecord", () => {
  const equal = (p: number, q: number): boolean => Object.is(p, q);

  test("matches records equal key by key, whatever the key order", () => {
    assert.equal(sameInputsRecord<string, number>({ a: 1, b: 2 }, { b: 2, a: 1 }, equal), true);
  });

  test("treats an absent key and an undefined one alike", () => {
    assert.equal(sameInputsRecord<string, number>({ a: 1, b: undefined }, { a: 1 }, equal), true);
  });

  test("tells a key present on one side only, or a different value, apart", () => {
    assert.equal(sameInputsRecord<string, number>({ a: 1 }, { a: 1, b: 2 }, equal), false);
    assert.equal(sameInputsRecord<string, number>({ a: 1, b: 2 }, { a: 1 }, equal), false);
    assert.equal(sameInputsRecord<string, number>({ a: 0 }, { a: -0 }, equal), false);
  });
});
