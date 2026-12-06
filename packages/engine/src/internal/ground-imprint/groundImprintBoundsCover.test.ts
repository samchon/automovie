import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { groundImprintBoundsCover } from "./groundImprintBoundsCover";

describe("groundImprintBoundsCover", () => {
  const box = { left: 0, right: 2, near: -1, far: 1 };

  test("covers the interior and the edges", () => {
    assert.equal(groundImprintBoundsCover(box, 1, 0), true);
    assert.equal(groundImprintBoundsCover(box, 2, 1), true);
    assert.equal(groundImprintBoundsCover(box, 0, -1), true);
  });

  test("excludes points outside", () => {
    assert.equal(groundImprintBoundsCover(box, 2.5, 0), false);
    assert.equal(groundImprintBoundsCover(box, 1, -1.5), false);
  });
});
