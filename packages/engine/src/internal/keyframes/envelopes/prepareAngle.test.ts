import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareAngle } from "./prepareAngle";

describe("prepareAngle", () => {
  test("crosses the seam along the short arc, relative to its start", () => {
    const arc = prepareAngle((3 * Math.PI) / 4, (-3 * Math.PI) / 4);
    assert.ok(Math.abs(arc(0.5) - Math.PI) <= 1e-15);
    assert.ok(Math.abs(arc(1) - (5 * Math.PI) / 4) <= 1e-15);
    assert.equal(arc(0), (3 * Math.PI) / 4);
  });

  test("keeps the wrapped sign of an exact half-turn", () => {
    assert.equal(prepareAngle(0, Math.PI)(0.5), Math.PI / 2);
    assert.equal(prepareAngle(0, -Math.PI)(0.5), -Math.PI / 2);
  });
});
