import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { wrapReactionDegrees } from "./wrapReactionDegrees";

test("wraps an angle into the half-open turn [-180, 180)", () => {
  for (const [given, expected] of [
    [0, 0],
    [179.5, 179.5],
    [180, -180],
    [-180, -180],
    [190, -170],
    [-190, 170],
    [540, -180],
    [-725, -5],
    [359.5, -0.5],
  ] as const)
    assert.equal(wrapReactionDegrees(given), expected, `${given}`);
});

test("keeps every angle congruent to its input modulo a full turn", () => {
  for (let degrees: number = -1080; degrees <= 1080; degrees += 37.25) {
    const wrapped: number = wrapReactionDegrees(degrees);
    assert.ok(wrapped >= -180 && wrapped < 180, `${degrees} -> ${wrapped}`);
    const turns: number = (degrees - wrapped) / 360;
    assert.ok(Math.abs(turns - Math.round(turns)) < 1e-12, `${degrees}`);
  }
});
