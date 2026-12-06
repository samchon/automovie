import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { HUMAN_BEND_STRAIN_RESERVE } from "../bend-strain/HUMAN_BEND_STRAIN_RESERVE";
import { reserveUnmadeBoundRange } from "./reserveUnmadeBoundRange";

test("pulls each end of the range in by the strain reserve's share of its width", () => {
  const reserve = reserveUnmadeBoundRange({ min: -20, max: 100 })!;
  assert.ok(nclose(reserve.lo, -20 + 120 * HUMAN_BEND_STRAIN_RESERVE, 1e-12));
  assert.ok(nclose(reserve.hi, 100 - 120 * HUMAN_BEND_STRAIN_RESERVE, 1e-12));
  assert.ok(nclose(reserve.lo + reserve.hi, 80, 1e-12));
});

test("reserves nothing for a joint without a range", () => {
  assert.equal(reserveUnmadeBoundRange(null), null);
  assert.equal(reserveUnmadeBoundRange(undefined), null);
});
