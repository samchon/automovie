import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ballDiameterBand } from "./ballDiameterBand";

describe("ballDiameterBand", (): void => {
  test("turns a rule's circumference band into the diameter band, c / π", (): void => {
    // IFAB Law 2: a football's circumference is 68 to 70 cm.
    const band = ballDiameterBand(0.68, 0.7, "IFAB Law 2");
    assert(Math.abs(band.minimum * Math.PI - 0.68) <= 1e-15, "minimum");
    assert(Math.abs(band.maximum * Math.PI - 0.7) <= 1e-15, "maximum");
    assert.equal(band.unit, "m");
    assert.equal(band.source, "IFAB Law 2");
  });

  test("keeps the band cited unless it is marked provisional", (): void => {
    assert.notEqual(ballDiameterBand(0.3, 0.31, "WBSC").provisional, true);
    assert.equal(ballDiameterBand(0.3, 0.31, "an estimate", true).provisional, true);
  });
});
