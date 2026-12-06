import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { wrapDegrees } from "./wrapDegrees";

test("maps angles into the half-open interval from -180 up to 180 degrees", (): void => {
  // The upper end 180 belongs to -180, so a whole and a half turn wrap there too.
  for (const [input, expected] of [
    [0, 0],
    [90, 90],
    [-180, -180],
    [180, -180],
    [190, -170],
    [-190, 170],
    [540, -180],
  ] as const)
    assert.equal(wrapDegrees(input), expected, `wrap ${input}`);
});
