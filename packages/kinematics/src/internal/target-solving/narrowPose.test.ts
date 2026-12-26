import type { IAutoMovieStagingGoal, IAutoMovieStagingScalar } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { ITimed } from "../leg-solving/ITimed";
import { orderSeconds } from "../schedule-setting/orderSeconds";
import { clockSeconds } from "../test/clockSeconds";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { narrowPose } from "./narrowPose";

type IProps = AutoMovieKinematicsPoseSolve.IProps;

/** A row of one hinge that is wanted at some degrees in the middle of a time. Its goal is the statement 3. */
const createBend = (
  middle: number,
  end: number,
  least: IAutoMovieStagingScalar,
  choices: Pick<IAutoMovieStagingGoal, "by" | "roots" | "approach"> = {},
): ITimed => {
  const goal = goalOnValue({ id: "bends", at: atMoment("middle"), body: "row", of: "low", axis: "turn", value: 0, spread: 0 });
  assert.ok(goal.aim.type === "measure");
  return timeStaging({
    ...TRIAL_SETTING, id: "row", end: atMoment("end"),
    bodies: [placeBody("row", createRowRig("row", ["low"]), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("middle", middle), momentAt("end", end),
      { ...goal, ...choices, aim: { ...goal.aim, within: { least } } },
    ],
  });
};

/** What the pose of the goal is asked with. */
const ask = ({ staging, schedule: { seconds } }: ITimed): IProps =>
  narrowPose({
    staging, seconds, second: seconds[staging.statements[3]!.from]!, side: "right",
    part: { statements: Int32Array.of(3), unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }], after: new Int32Array(0) },
    near: { bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0), velocity: null, rates: null }] },
    guess: null, costs: Float64Array.of(1), habits: new Int32Array(0), kept: [], ways: [], moved: [], solids: null, bases: null, masses: [],
    reach: null, rates: null, rounds: 1,
  }).props;

describe("The question about one pose", (): void => {
  test("another tempo of the same movement asks the same", (): void => {
    assert.deepEqual(ask(createBend(1, 2, 20)), ask(createBend(1.7, 5.3, 20)));
  });

  test("another angle asks something else", (): void => {
    assert.notDeepEqual(ask(createBend(1, 2, 20)), ask(createBend(1, 2, 21)));
  });

  const coordinate = { body: "row", of: "low", axis: "turn" };
  for (const choices of [
    { by: [coordinate] },
    { roots: [] },
    { approach: { own: [{ coordinate }] } },
  ]) {
    test(`a static goal with ${Object.keys(choices)[0]} reads only the order of its moments`, (): void => {
      assert.deepEqual(
        ask(createBend(1, 2, 20, choices)),
        ask(createBend(1.7, 5.3, 20, choices)),
      );
    });
  }

  test("a curve in a goal with explicit freedoms still reads elapsed seconds", (): void => {
    const rising: IAutoMovieStagingScalar = {
      keys: [{ at: atMoment("begin"), value: 0 }, { at: atMoment("end"), value: 40 }],
    };
    const choices = { by: [coordinate], roots: [] };
    const first: IProps = ask(createBend(1, 2, rising, choices));
    const later: IProps = ask(createBend(1.5, 4, rising, choices));
    assert.deepEqual([first.second, later.second], [1, 1.5]);
    assert.deepEqual([Math.max(...first.seconds), Math.max(...later.seconds)], [2, 4]);
  });

  test("a wish that changes over time keeps its seconds, because its value hangs on them", (): void => {
    const rising: IAutoMovieStagingScalar = { keys: [{ at: atMoment("begin"), value: 0 }, { at: atMoment("end"), value: 40 }] };
    const [slow, fast]: readonly IProps[] = [ask(createBend(1, 2, rising)), ask(createBend(1, 4, rising))];
    assert.deepEqual([slow!.second, fast!.second], [1, 1]);
    assert.deepEqual([Math.max(...slow!.seconds), Math.max(...fast!.seconds)], [2, 4]);
  });
});

describe("Seconds by their order alone", (): void => {
  test("the asked one is 0, equal ones stay equal, and one that never comes stays so", (): void => {
    const { second, seconds } = orderSeconds({ second: 1.5, seconds: Float64Array.from(clockSeconds(0, 4, 1.5, 0.25, 4, null)) });
    assert.equal(second, 0);
    assert.deepEqual([...seconds.subarray(0, 5)], [-2, 1, 0, -1, 1]);
    const never: number = seconds[5]!;
    assert.deepEqual([never < second, never === second, never > second], [false, false, false]);
  });

  test("a second at which no moment lies stands between its neighbours", (): void => {
    assert.deepEqual([...orderSeconds({ second: 1, seconds: Float64Array.of(0, 2, 3) }).seconds], [-1, 1, 2]);
  });
});
