import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { hold } from "./hold";

describe("hold", () => {
  test("computes once and serves the value on every read", () => {
    let runs: number = 0;
    const read = hold((): number => ++runs * 10);
    assert.equal(runs, 1);
    assert.equal(read(), 10);
    assert.equal(read(), 10);
    assert.equal(runs, 1);
  });

  test("defers a refusal to each read, rethrowing the same error", () => {
    const refused: Error = new Error("refused");
    let runs: number = 0;
    const read = hold((): number => {
      ++runs;
      throw refused;
    });
    assert.throws(read, (e: unknown): boolean => e === refused);
    assert.throws(read, (e: unknown): boolean => e === refused);
    assert.equal(runs, 1);
  });
});
