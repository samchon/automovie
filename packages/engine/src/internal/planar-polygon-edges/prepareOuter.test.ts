import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareOuter } from "./prepareOuter";

describe("prepareOuter", () => {
  // The left edge of the clockwise unit square runs up from (0, 0) to (0, 1).
  const outer = prepareOuter({ x: 0, y: 0 }, { x: 0, y: 1 });

  test("holds strictly left of a clockwise edge, outside the polygon", () => {
    assert.equal(outer({ x: -1, y: 0.5 }), true);
    assert.equal(outer({ x: 1, y: 0.5 }), false);
  });

  test("excludes the edge's own line", () => {
    assert.equal(outer({ x: 0, y: 0.5 }), false);
    assert.equal(outer({ x: 0, y: 2 }), false);
  });
});
