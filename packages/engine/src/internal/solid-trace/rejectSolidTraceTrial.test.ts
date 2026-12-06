import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineSolidTraceSolve } from "../../geometry/AutoMovieEngineSolidTraceSolve";
import { rejectSolidTraceTrial } from "./rejectSolidTraceTrial";

describe("rejectSolidTraceTrial", () => {
  test("records the trial with a copy of its chart and answers null", () => {
    const state = { trial: null } as unknown as AutoMovieEngineSolidTraceSolve.IObservation;
    const chart = [0.25, 0.5];
    assert.equal(rejectSolidTraceTrial(state, "gap" as AutoMovieEngineSolidTraceSolve.Reason, chart, 3), null);
    assert.deepEqual(state.trial, { reason: "gap", chart: [0.25, 0.5], face: 3 });
    chart[0] = 9;
    assert.equal(state.trial!.chart[0], 0.25);
  });

  test("answers null without an observation", () => {
    assert.equal(rejectSolidTraceTrial(undefined, "gap" as AutoMovieEngineSolidTraceSolve.Reason, [0, 0], 0), null);
  });
});
