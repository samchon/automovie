import type { AutoMovieArchetypeEquineJointLimits } from "../../animals/AutoMovieArchetypeEquineJointLimits";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compareEquineJointLimitsArchetype } from "./compareEquineJointLimitsArchetype";

const FORE: AutoMovieArchetypeEquineJointLimits.IStudy["doi"] = "10.3389/fvets.2021.752375";
const GONIOMETRY: AutoMovieArchetypeEquineJointLimits.IStudy["doi"] = "10.3415/VCOT-15-11-0182";

describe("compareEquineJointLimitsArchetype", (): void => {
  test("places an elbow angle against the Table 3 means in standard deviations", (): void => {
    // Elbow flexion 58.1 +/- 8.2 and extension 129.8 +/- 9.4 degrees.
    const comparison: AutoMovieArchetypeEquineJointLimits.IComparison | null = compareEquineJointLimitsArchetype("leftForeRadius", FORE, 66.3);
    assert.ok(comparison !== null);
    assert.equal(comparison.position, "between-endpoint-means");
    assert.ok(nclose(comparison.flexionStandardDeviations, 1, 1e-12));
    assert.ok(nclose(comparison.extensionStandardDeviations, (66.3 - 129.8) / 9.4, 1e-12));
    assert.equal(comparison.observation.study.doi, FORE);
  });

  test("classifies angles beyond either endpoint mean", (): void => {
    assert.equal(compareEquineJointLimitsArchetype("rightForeRadius", FORE, 40)?.position, "below-flexion-mean");
    assert.equal(compareEquineJointLimitsArchetype("rightForeRadius", FORE, 140)?.position, "above-extension-mean");
    // The endpoint means themselves are between.
    assert.equal(compareEquineJointLimitsArchetype("rightForeRadius", FORE, 58.1)?.position, "between-endpoint-means");
    assert.equal(compareEquineJointLimitsArchetype("rightForeRadius", FORE, 129.8)?.position, "between-endpoint-means");
  });

  test("reads the selected study's row", (): void => {
    const comparison: AutoMovieArchetypeEquineJointLimits.IComparison | null = compareEquineJointLimitsArchetype("leftHindCannon", GONIOMETRY, 47);
    assert.ok(comparison !== null);
    // Goniometric tarsus flexion 40 +/- 7 degrees.
    assert.ok(nclose(comparison.flexionStandardDeviations, 1, 1e-12));
  });

  test("returns null for a joint with no observation", (): void => {
    assert.equal(compareEquineJointLimitsArchetype("leftForeHumerus", FORE, 90), null);
  });

  test("refuses an angle outside a turn and a study that did not measure the joint", (): void => {
    assert.throws(() => compareEquineJointLimitsArchetype("leftForeRadius", FORE, -0.1), RangeError);
    assert.throws(() => compareEquineJointLimitsArchetype("leftForeRadius", FORE, 360.1), RangeError);
    assert.throws(() => compareEquineJointLimitsArchetype("leftForeRadius", GONIOMETRY, 90), RangeError);
    assert.doesNotThrow(() => compareEquineJointLimitsArchetype("leftForeRadius", FORE, 360));
  });
});
