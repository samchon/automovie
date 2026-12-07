import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { prepareStandStance } from "../../foot-support/prepareStandStance";
import { prepareRested } from "./prepareRested";

describe("prepareRested", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});

  test("leaves the posture itself while the hands still hang, with or without armrests", () => {
    assert.equal(prepareRested(body, undefined, 0)(posture, 0), posture);
    assert.equal(prepareRested(body, {}, 0)(posture, 0), posture);
    assert.equal(prepareRested(body, { left: { x: 0.3, y: 0.7, z: 0 } }, 0)(posture, 0), posture);
  });
});
