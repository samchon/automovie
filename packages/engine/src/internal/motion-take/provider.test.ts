import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { provider } from "./provider";

describe("provider", () => {
  test("returns the provider id", () => {
    assert.equal(provider({ id: "motions", version: "0.5.1" }, "p"), "motions");
  });
  test("checks the version before the id", () => {
    assert.throws(() => provider({ id: " x", version: 1 }, "p"), { message: "take-schema: p.version expected a string without surrounding whitespace" });
    assert.throws(() => provider({ id: " x", version: "1" }, "p"), { message: "take-schema: p.id expected a string without surrounding whitespace" });
  });
});
