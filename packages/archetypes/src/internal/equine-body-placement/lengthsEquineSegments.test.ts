import type { IQuadrupedProportionsLengths } from "../quadruped-anatomy/IQuadrupedProportionsLengths";
import { HORSE_LENGTHS } from "../quadruped-anatomy/HORSE_LENGTHS";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { EQUINE_SEGMENTS_BREEDS } from "./EQUINE_SEGMENTS_BREEDS";
import { lengthsEquineSegments } from "./lengthsEquineSegments";

describe("lengthsEquineSegments", (): void => {
  test("keeps the horse's lengths for the Thoroughbred reference", (): void => {
    assert.deepEqual(lengthsEquineSegments(EQUINE_SEGMENTS_BREEDS.thoroughbred), HORSE_LENGTHS);
  });

  test("scales each distal segment by its withers-relative ratio to the reference", (): void => {
    // Shetland forearm 30.3 of 105.3 cm withers against the Thoroughbred's 45.4 of 161.4 cm.
    const lengths: Readonly<IQuadrupedProportionsLengths> = lengthsEquineSegments(EQUINE_SEGMENTS_BREEDS.shetland);
    assert.ok(nclose(lengths.fore[1], HORSE_LENGTHS.fore[1] * (30.3 / 105.3) / (45.4 / 161.4), 1e-12));
    assert.ok(nclose(lengths.hind[2], HORSE_LENGTHS.hind[2] * (29.1 / 105.3) / (46.5 / 161.4), 1e-12));
    assert.ok(nclose(lengths.trunk, HORSE_LENGTHS.trunk * (58.8 / 105.3) / (87.2 / 161.4), 1e-12));
  });

  test("keeps the proximal segments, which the survey did not measure", (): void => {
    const lengths: Readonly<IQuadrupedProportionsLengths> = lengthsEquineSegments(EQUINE_SEGMENTS_BREEDS.mammothJackstock);
    assert.equal(lengths.fore[0], HORSE_LENGTHS.fore[0]);
    assert.equal(lengths.hind[0], HORSE_LENGTHS.hind[0]);
  });
});
