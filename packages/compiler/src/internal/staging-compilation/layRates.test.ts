import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagingPath, IAutoMovieStagingResult, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { withTimed } from "../test/trial/withTimed";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { isRated } from "./isRated";
import { layBase } from "./layBase";
import { leadTargets } from "./leadTargets";

/** Degrees that decide nothing here. */
const SLACK: number = 0.2;

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/** A hinge of an arm runs at 40 degrees a second between two moments. */
const run = (id: string, from: string, to: string, ramp: number, rate: number = 40): IAutoMovieStagingPath => ({
  type: "path", id, location: TRIAL_LOCATION, during: spanOf(atMoment(from), atMoment(to)), pace: { type: "even", ramp },
  course: { type: "rate", coordinate: { body: "arm", of: "h0" }, rate },
});
const reaches = (at: string, value: number): IAutoMovieStagingStatement =>
  goalOnValue({ id: `reaches-${at}`, at: atMoment(at), body: "arm", of: "h0", axis: "turn", value, spread: 0.1 });

/** The turn of the hinge at some seconds, with the ways to its targets. The half comes after 2 of 4 seconds. */
const turnAt = (statements: readonly IAutoMovieStagingStatement[], seconds: readonly number[]): readonly number[] => {
  const drive = createDrive(statements);
  const arm = placeBody("arm", createReachRig("arm", ["y", "y"], 1, 0), {}, true);
  return withTimed({ ...drive, bodies: [...drive.bodies, arm] }, (timed: ITimed): readonly number[] => {
    const body: number = timed.staging.bodies.findIndex(({ id }) => id === "arm");
    let movement: IMovement = { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] };
    for (const step of timed.steps.keys()) ({ movement } = valueOf(leadTargets(timed, movement, step)));
    const curve = movement.pieces.find((one) => one.body === body)!.coordinates[0]!;
    return seconds.map((second) => {
      const value: Float64Array = new Float64Array(1);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "left", value, null, 0);
      return value[0]!;
    });
  });
};
const nearAt = (found: readonly number[], expected: readonly number[], what: string): void =>
  found.forEach((value, index) => near(value, expected[index]!, SLACK, `${what}, number ${index}`));

describe("A coordinate that runs at a stated rate", (): void => {
  test("it turns by its rate and stays where that has led it", (): void => {
    nearAt(turnAt([run("runs", "begin", "half", 0)], [0, 1, 2, 3, 4]), [0, 40, 80, 80, 80], "an even run");
    // Each ramp covers half of what the full rate would.
    nearAt(turnAt([run("runs", "begin", "half", 0.5)], [0.5, 1.5, 2, 4]), [10, 50, 60, 60], "a run with ramps");
  });

  test("a second run goes on from the end of the first one", (): void => {
    nearAt(turnAt([run("back", "half", "end", 0, -30), run("forth", "begin", "half", 0)], [2, 3, 4]), [80, 50, 20], "two runs");
  });

  test("a run begins where a way has led, and a way sets off where a run has ended", (): void => {
    nearAt(turnAt([reaches("half", 30), run("runs", "half", "end", 0.5)], [2, 4]), [30, 90], "a way before a run");
    nearAt(turnAt([run("runs", "begin", "half", 0.5), reaches("end", 20)], [1, 2, 4]), [30, 60, 20], "a way behind a run");
  });

  test("a base that begins behind a run takes the coordinate over", (): void => {
    const rests: IAutoMovieStagingStatement = baseOf("rests", "arm", spanOf(atMoment("half"), atMoment("end")), [
      { at: atMoment("half"), values: [{ of: "h0", axis: "turn", value: 0 }] },
      { at: atMoment("end"), values: [{ of: "h0", axis: "turn", value: 0 }] },
    ], { ramp: 1 });
    nearAt(turnAt([run("runs", "begin", "half", 0.5), rests], [2, 3, 4]), [60, 0, 0], "a base behind a run");
  });

  test("no pose finds the coordinate within its run or at its end, and one may at its begin", (): void => {
    const timed = { rates: [{ statement: 0, body: 1, coordinate: 2, interval: { start: 1, end: 2 }, ramp: 0 }] } as unknown as Pick<ITimed, "rates">;
    assert.deepEqual([0.5, 1, 1.5, 2, 2.5].map((second) => isRated(timed, 1, 2, second)), [false, false, true, true, false]);
    assert.deepEqual([isRated(timed, 0, 2, 1.5), isRated(timed, 1, 0, 1.5)], [false, false]);
  });
});
