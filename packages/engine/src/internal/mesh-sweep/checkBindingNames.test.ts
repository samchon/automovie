import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { checkBindingNames } from "./checkBindingNames";

describe("checkBindingNames", () => {
  test("admits a record whose keys are all named, or no record", () => {
    assert.doesNotThrow(() => checkBindingNames(["a", "b"], { b: 1 }, "sweep"));
    assert.doesNotThrow(() => checkBindingNames(["a"], undefined, "sweep"));
  });

  test("refuses the first unknown key, naming what it binds", () => {
    assert.throws(() => checkBindingNames(["a"], { a: 1, c: 2, d: 3 }, "node"), /^Error: binding names unknown node c$/);
  });
});
