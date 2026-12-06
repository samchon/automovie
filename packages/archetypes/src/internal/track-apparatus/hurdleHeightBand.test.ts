import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { hurdleHeightBand } from "./hurdleHeightBand";

test("admits the rule's height to 3 mm either way, in metres", (): void => {
  const band = hurdleHeightBand(1.067, "men's 110 m");
  assert.ok(Math.abs(band.minimum - 1.064) <= 1e-12 && Math.abs(band.maximum - 1.07) <= 1e-12);
  assert.equal(band.unit, "m");
  assert.match(band.source, /the men's 110 m 1\.067 m, with a 3 mm tolerance/);
});
