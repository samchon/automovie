import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve, IAutoMovieStaging, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { layBase } from "../root-carrying/layBase";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { finishMovement } from "./finishMovement";
import { playMovement } from "./playMovement";
import { resumeMovement } from "./resumeMovement";

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
};
const at = (piece: IAutoMovieResolvedPieces, i: number, second: number, side: "left" | "right"): number[] => {
  const curve = piece.coordinates[i];
  if (!curve) return [piece.still[i]!, 0];
  const value = new Float64Array(1);
  const rate = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value, rate, 0);
  return [value[0]!, rate[0]!];
};
const stage = (second: number, add: boolean): IAutoMovieStaging => ({
  ...TRIAL_SETTING, id: "limit", end: atMoment("end"),
  bodies: [placeBody("arm", createReachRig("arm", ["x", "y"], 1, 0), {}, true)],
  statements: [
    momentAt("begin", 0), momentAt("stop", second), momentAt("end", 4),
    ...add ? [{
      type: "addition" as const, id: "offset", during: spanOf(atMoment("begin"), atMoment("end")), ramp: 0,
      law: { type: "keys" as const, curve: { keys: [{ at: atMoment("begin"), value: 10 }, { at: atMoment("end"), value: 10 }] } },
      on: [{ type: "coordinate" as const, coordinate: { body: "arm", of: "h0", axis: "turn" }, factor: 1 }],
    }] : [],
  ],
});


/** Two opposite turns, each peaking at the stated number of degrees at 2 s. The stops are at ±170°. */
function check(second: number, peak: number, add: boolean): void {
  withTimed(stage(second, add), (timed: ITimed): void => {
    const laid = valueOf(layBase(timed));
    const curve = (speed: number): IAutoMovieStagedCurve => ({
      kind: "scalar", width: 1, times: Float64Array.of(0, 4), coefficients: Float64Array.of(0, speed, -speed / 4, 0),
    });
    const correction: IAutoMovieResolvedPieces = {
      ...laid.stated[0]!, place: null, attitude: null, coordinates: [curve(peak), curve(-peak)],
    };
    const prior: IMovement = valueOf(playMovement(timed, { ...laid, led: [], corrections: [correction], masses: [] }));
    const bodies = new Set([0]);
    const finished: IMovement = finishMovement(prior, bodies, second);
    const begin: number = timed.schedule.seconds.indexOf(second);
    const after: IMovement = valueOf(resumeMovement({ ...timed, begin }, laid, { bodies, finished, loose: [] }));
    const front = finished.pieces.at(-1)!;
    const incoming = after.pieces.find(({ interval }) => interval.start < second && second <= interval.end)!;
    const behind = after.pieces.find(({ interval }) => interval.start <= second && second < interval.end)!;
    for (const i of [0, 1]) {
      const expected = at(front, i, second, "left");
      assert.deepEqual(expected, at(prior.pieces[0]!, i, second, "left"));
      assert.deepEqual(at(incoming, i, second, "left"), expected);
      assert.deepEqual(at(behind, i, second, "right"), expected);
      if (second === 2 && peak === 200) assert.deepEqual(expected, [i === 0 ? 170 : -170, 0]);
      if (second === 3 && peak === 200 && !add) assert.deepEqual(expected, i === 0 ? [135, -77.5] : [-135, 77.5]);
      const end = at(behind, i, 4, "left");
      // The final evaluation of a cubic has roundoff at the scale of its coefficients.
      const roundoff: number = 16 * Number.EPSILON * peak;
      assert.ok(Math.abs(end[0]! - (add && i === 0 ? 10 : 0)) <= roundoff);
      assert.ok(Math.abs(end[1]!) <= roundoff);
    }
    assert.deepEqual(timed.told, []);
  });
}

describe("A resumed correction at a range stop", (): void => {
  test("both axes keep the played value and rate on either side of the stop", (): void => {
    for (const second of [1, 2, 2.5, 3, 3.25, 3.5]) check(second, 200, false);
  });
  test("an unconstrained correction still runs out once", (): void => {
    for (const second of [1, 2, 2.5, 3, 3.25, 3.5]) check(second, 100, false);
  });
  test("an addition underneath the stopped curve is counted once", (): void => {
    for (const second of [1, 2, 3]) check(second, 200, true);
  });
});
