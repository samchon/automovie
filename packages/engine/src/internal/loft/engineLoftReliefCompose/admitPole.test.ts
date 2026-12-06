import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineLoftAdmissionError } from "../AutoMovieEngineLoftAdmissionError";
import { admitPole } from "./admitPole";

describe("admitPole", () => {
  test("refuses a nonzero relief value at a collapsed pole", () => {
    assert.throws(
      () => admitPole([0, 1e-300, 0], true),
      (error: unknown): boolean =>
        error instanceof AutoMovieEngineLoftAdmissionError && /deformed pole/.test(error.message),
    );
  });

  test("admits a vanishing relief at a collapsed pole", () => {
    assert.doesNotThrow(() => admitPole([0, 0, 0], true));
  });

  test("admits any relief away from a pole", () => {
    assert.doesNotThrow(() => admitPole([4, 1, -2], false));
  });
});
