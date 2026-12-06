import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareOrRefuse } from "./prepareOrRefuse";

describe("prepareOrRefuse", (): void => {
  test("returns the prepared reader itself", (): void => {
    const reader = (a: number, b: number): number => a + b;
    const bound = prepareOrRefuse(() => reader);
    assert.equal(bound, reader);
    assert.equal(bound(2, 3), 5);
  });

  test("rethrows the preparation error on every call", (): void => {
    const error: Error = new Error("not prepared");
    const bound = prepareOrRefuse((): ((t: number) => number) => {
      throw error;
    });
    for (let call: number = 0; call < 2; ++call) {
      let caught: unknown;
      try {
        bound(0);
      } catch (thrown) {
        caught = thrown;
      }
      assert.equal(caught, error);
    }
  });
});
