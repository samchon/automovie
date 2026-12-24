import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieGeometrySolidTraceSolve } from "../../geometry/solid/AutoMovieGeometrySolidTraceSolve";
import { recordSolidTraceFailure } from "./recordSolidTraceFailure";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const JET = { p: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] } as unknown as IAutoMovieSolidSurface.IJet;
const REASON = "budget" as AutoMovieGeometrySolidTraceSolve.Reason;

describe("recordSolidTraceFailure", () => {
  test("records the held meeting overlaid by the given data, copying every array", () => {
    const state = {
      meeting: { gap: 0.5, residual: [1, 2], jacobian: null, part: JET, host: null, budget: 4 },
      trial: { reason: REASON, chart: [0.1, 0.2], face: 1 },
    } as unknown as AutoMovieGeometrySolidTraceSolve.IObservation;
    const jacobian = [[1, 0], [0, 1]];
    assert.equal(recordSolidTraceFailure(state, REASON, [0.3, 0.4], 2, { gap: 0.25, jacobian }), null);
    const failure = state.failure!;
    assert.deepEqual(failure, {
      reason: REASON,
      chart: [0.3, 0.4],
      face: 2,
      gap: 0.25,
      residual: [1, 2],
      jacobian: [[1, 0], [0, 1]],
      part: JET,
      host: null,
      budget: 4,
      lastRejectedTrial: { reason: REASON, chart: [0.1, 0.2], face: 1 },
    });
    assert.notEqual(failure.jacobian![0], jacobian[0]);
    assert.notEqual(failure.part!.p, JET.p);
  });

  test("records nulls for what neither the meeting nor the data holds", () => {
    const state = { trial: null } as unknown as AutoMovieGeometrySolidTraceSolve.IObservation;
    recordSolidTraceFailure(state, REASON, [0, 0], 0);
    const failure = state.failure!;
    assert.deepEqual([failure.gap, failure.residual, failure.jacobian, failure.part, failure.host, failure.budget, failure.lastRejectedTrial], [null, null, null, null, null, null, null]);
  });
});
