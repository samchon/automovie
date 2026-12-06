import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { estimateSwordBand } from "./estimateSwordBand";
import { SWORD_ESTIMATE_SOURCE } from "./SWORD_ESTIMATE_SOURCE";

describe("estimateSwordBand", (): void => {
  test("bands metres between the given ends, provisional, under the swords' estimate source", (): void => {
    const band = estimateSwordBand(0.02, 0.035);
    assert.equal(band.unit, "m");
    assert.equal(band.minimum, 0.02);
    assert.equal(band.maximum, 0.035);
    assert.equal(band.source, SWORD_ESTIMATE_SOURCE);
    assert.equal(band.provisional, true);
  });
});
