import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTimingAimed } from "./prepareHumanTimingAimed";

/** McIntosh et al. 2018: −0.30607 + 0.29727 log10(mm) + 0.65 × width. */
function seconds(distance: number, width: number): number {
  return -0.30607 + 0.29727 * Math.log10(1000 * distance) + 0.65 * width;
}

test("times a stopping movement by the log of its millimetres plus its target width", () => {
  const aimed = prepareHumanTimingAimed(0.05);
  assert.equal(aimed(0.2), seconds(0.2, 0.05));
  assert.equal(aimed(2), seconds(2, 0.05));
  // Each decade of distance adds the amplitude slope.
  assert.ok(Math.abs(aimed(2) - aimed(0.2) - 0.29727) < 1e-12);
});

test("holds the time of the shortest measured amplitude below it", () => {
  const aimed = prepareHumanTimingAimed(0);
  assert.equal(aimed(0.05), seconds(0.17, 0));
  assert.equal(aimed(-1), seconds(0.17, 0));
});

test("reads a negative width as a point target", () => {
  assert.equal(prepareHumanTimingAimed(-0.1)(0.5), prepareHumanTimingAimed(0)(0.5));
});
