import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { matches } from "./matches";

describe("matches", () => {
  test("matches the marker itself and its numbered repeats", () => {
    assert.equal(matches("strike", "strike"), true);
    assert.equal(matches("strike0", "strike"), true);
    assert.equal(matches("strike12", "strike"), true);
  });

  test("matches no other name that starts with the marker", () => {
    assert.equal(matches("strikeEnd", "strike"), false);
    assert.equal(matches("strike1a", "strike"), false);
    assert.equal(matches("strike-1", "strike"), false);
    assert.equal(matches("stri", "strike"), false);
    assert.equal(matches("restrike1", "strike"), false);
  });
});
