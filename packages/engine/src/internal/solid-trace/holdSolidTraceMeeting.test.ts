import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSolidSurface } from "@automovie/interface";

import type { AutoMovieEngineSolidTraceSolve } from "../../geometry/AutoMovieEngineSolidTraceSolve";
import { holdSolidTraceMeeting } from "./holdSolidTraceMeeting";

describe("holdSolidTraceMeeting", () => {
  test("holds the meeting with no Jacobian yet", () => {
    const state = {} as AutoMovieEngineSolidTraceSolve.IObservation;
    const part = { p: [1, 2, 3] } as IAutoMovieSolidSurface.IJet;
    const host = { p: [0, 0, 0] } as IAutoMovieSolidSurface.IJet;
    holdSolidTraceMeeting(state, 0.5, [0.1, -0.2], part, host, 7);
    assert.deepEqual(state.meeting, { gap: 0.5, residual: [0.1, -0.2], jacobian: null, part, host, budget: 7 });
  });
});
