import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBand as Band, type IAutoMovieArchetypeBand } from "../index";

describe("Measurement bands", (): void => {
  test("retain units, source and optional estimate status", (): void => {
    const measured: IAutoMovieArchetypeBand = {
      minimum: 1,
      maximum: 2,
      unit: "kg",
      source: "weighed specimens",
    };
    assert.deepEqual(Band.of("kg", 1, 2, measured.source), measured);
    assert.deepEqual(Band.of("kg", 1, 2, measured.source, true), {
      ...measured,
      provisional: true,
    });
  });

  test("allow a fixed value or an open upper bound in metres", (): void => {
    assert.deepEqual(Band.metres(0.5, 0.5, "gauge"), {
      minimum: 0.5,
      maximum: 0.5,
      unit: "m",
      source: "gauge",
    });
    assert.equal(Band.metres(0, Infinity, "nonnegative length").maximum, Infinity);
  });

  test("refuse reversed endpoints", (): void => {
    assert.throws(() => Band.of("m", 2, 1, "gauge"), /least to its greatest/u);
  });
});
