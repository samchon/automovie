import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_BEND_STRAIN_RESERVE } from "./HUMAN_BEND_STRAIN_RESERVE";
import { preparePast } from "./preparePast";

test("reads nothing past an absent range", (): void => {
  assert.equal(preparePast(null)(1e3), 0);
  assert.equal(preparePast(undefined)(-1e3), 0);
});

test("measures the excess past each end drawn inward by the reserve", (): void => {
  const past = preparePast({ min: -10, max: 90 });
  const reserve: number = HUMAN_BEND_STRAIN_RESERVE * 100;
  assert.equal(past(40), 0);
  assert.equal(past(-10 + reserve), 0);
  assert.equal(past(90 - reserve), 0);
  assert.equal(past(-10), reserve);
  assert.equal(past(-30), 20 + reserve);
  assert.equal(past(100), 10 + reserve);
});
