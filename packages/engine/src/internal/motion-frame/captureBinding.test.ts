import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureBinding } from "./captureBinding";

describe("captureBinding", () => {
  test("binds once and returns the same value on every read", () => {
    let calls: number = 0;
    const read = captureBinding(() => ({ calls: ++calls }));
    assert.equal(read(), read());
    assert.equal(calls, 1);
  });

  test("defers a binding's refusal to each read, rethrowing the same error", () => {
    const refusal = new RangeError("no such link");
    const read = captureBinding((): number => {
      throw refusal;
    });
    for (let k = 0; k < 2; ++k)
      assert.throws(read, (error: unknown) => error === refusal);
  });
});
