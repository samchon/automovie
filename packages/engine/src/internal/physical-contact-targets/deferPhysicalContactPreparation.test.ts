import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { deferPhysicalContactPreparation } from "./deferPhysicalContactPreparation";

describe("deferPhysicalContactPreparation", () => {
  test("prepares once and returns the same value on every read", () => {
    let calls = 0;
    const value = { rows: [1] };
    const read = deferPhysicalContactPreparation(() => {
      calls++;
      return value;
    });
    assert.equal(read(), value);
    assert.equal(read(), value);
    assert.equal(calls, 1);
  });

  test("defers a preparation failure to each read", () => {
    const error = new RangeError("bad target");
    const read = deferPhysicalContactPreparation((): number => {
      throw error;
    });
    assert.throws(read, (thrown: unknown) => thrown === error);
    assert.throws(read, (thrown: unknown) => thrown === error);
  });
});
