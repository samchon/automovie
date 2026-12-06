import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { contains } from "./contains";

describe("contains", () => {
  test("holds every station without a map", () => {
    assert.equal(contains(undefined, 1e300), true);
  });

  test("keeps the root side of the pole, endpoint tolerance included", () => {
    const bottom = { type: "root" as const, pole: 1, end: "bottom" as const };
    assert.equal(contains(bottom, 1), true);
    assert.equal(contains(bottom, 1 - 1e-13), true);
    assert.equal(contains(bottom, 0.5), false);
    assert.equal(contains({ type: "root", pole: 1, end: "top" }, 0.5), true);
    assert.equal(contains({ type: "root", pole: 1, end: "top" }, 1.5), false);
  });

  test("keeps the closed angle span, endpoint tolerance included", () => {
    const angle = { type: "angle" as const, bottom: 0, top: 4 };
    assert.equal(contains(angle, 0), true);
    assert.equal(contains(angle, 4 + 1e-12), true);
    assert.equal(contains(angle, -0.1), false);
    assert.equal(contains(angle, 4.1), false);
  });
});
