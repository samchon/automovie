import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bindLeaf } from "./bindLeaf";

describe("bindLeaf", () => {
  test("passes the input only when one is given, so a reader sees its own arity", () => {
    const seen: number[] = [];
    const at = bindLeaf<number, string>(() => (...args: [number, string?]) => {
      seen.push(args.length);
      return args[0];
    });
    assert.equal(at(1.5), 1.5);
    assert.equal(at(2, "pose"), 2);
    assert.deepEqual(seen, [1, 2]);
  });

  test("binds the reader once and delivers its refusal on each read", () => {
    let binds: number = 0;
    const at = bindLeaf<number, unknown>(() => {
      ++binds;
      throw new RangeError("unknown site");
    });
    assert.equal(binds, 1);
    assert.throws(() => at(0), /unknown site/);
  });
});
