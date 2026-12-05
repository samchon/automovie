import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeBand as Band } from "../index";

describe("Measurement bands", (): void => {
  test("uses metres for the dimensional convenience entry", (): void => {
    assert.deepEqual(Band.metres(0.5, 0.5, "gauge"), {
      minimum: 0.5,
      maximum: 0.5,
      unit: "m",
      source: "gauge",
    });
  });
});
