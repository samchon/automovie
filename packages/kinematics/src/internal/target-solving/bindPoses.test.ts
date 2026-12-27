import type { IAutoMovieStagingGoal, IAutoMovieStagingScalar } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { bindPoses } from "./bindPoses";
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
const ask = ({ staging, schedule: { seconds } }: ITimed, masses: IProps["masses"] = []): IProps =>
  narrowPose({
    staging, seconds, second: seconds[staging.statements[3]!.from]!, side: "right",
    part: { statements: Int32Array.of(3), unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }], after: new Int32Array(0) },
    near: { bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0), velocity: null, rates: null }] },
    guess: null, costs: Float64Array.of(1), habits: new Int32Array(0), kept: [], ways: [], moved: [], solids: null, bases: null, masses,
    reach: null, rates: null, rounds: 1,
  }).props;

test("a settled solve without the requested answer cannot stand for another pass", () => {
  const props = ask(createBend(1, 2, 0));
  let solves = 0;
  const { solvePose } = bindPoses({
    prepareClearance: () => assert.fail("no solids"),
    solvePose: (_, asked) => {
      ++solves;
      const solved = AutoMovieKinematicsPoseSolve.solve(asked);
      assert.ok(solved.success && solved.value.stopped === "settled");
      assert.equal(solved.value.answers.length, 1);
      return solves > 1 ? solved : { ...solved, value: { ...solved.value, answers: [] } };
    },
  });
  for (let pass = 0; pass < 3; ++pass) {
    const statements = props.staging.statements.map((one) => ({
      ...one, address: { ...one.address, passes: [pass] },
    }));
    const reply = solvePose("goal", { ...props, staging: { ...props.staging, statements } });
    assert.equal(reply.value?.answers.length, pass ? 1 : 0);
  }
  assert.equal(solves, 2);
});

test("only the requested hinge reaches the solver across repeated passes", () => {
  for (const size of [4, 8]) {
    const input = ask(createBend(1, 2, 0));
    const selected = input.staging.bodies[0]!;
    const pose = input.near.bodies[0]!;
    const visits: number[] = [];
    const solves: number[] = [];
    const bound = bindPoses({
      prepareClearance: () => assert.fail("A hinge value has no collision question."),
      solvePose: (_unit, question) => {
        assert.deepEqual(question.staging.bodies.map(({ id }) => id), [selected.id]);
        assert.equal(question.near.bodies.length, 1);
        solves.push(question.near.bodies[0]!.values[0]!);
        return AutoMovieKinematicsPoseSolve.solve(question);
      },
    });
    const run = (pass: number, degrees: number) => {
      const staging = {
        ...input.staging,
        statements: input.staging.statements.map(one => ({
          ...one, address: { ...one.address, passes: [pass] },
        })),
      };
      const near = { bodies: [{ ...pose, values: Float64Array.of(degrees) }] };
      const other = Array.from({ length: size }, (_, i) => i + 1);
      const result = bound.solvePose("row", {
        ...input,
        staging: {
          ...staging,
          bodies: [...staging.bodies, ...other.map(body => ({
            ...selected, id: "idle-" + body,
            get rig() {
              visits.push(body);
              return selected.rig;
            },
          }))],
        },
        near: {
          bodies: [...near.bodies, ...other.map(body => ({
            ...pose, body,
            get values() {
              visits.push(body);
              return pose.values;
            },
          }))],
        },
      });
      const direct = AutoMovieKinematicsPoseSolve.solve({ ...input, staging, near });
      assert.ok(direct.success && direct.value.stopped === "settled");
      assert.equal(direct.value.answers[0]?.outcome.type, "met");
      assert.deepEqual(result, direct);
      assert.deepEqual(visits, []);
    };
    for (let pass = 0; pass < size; ++pass) run(pass, 0);
    assert.deepEqual(solves, [0]);
    // The same path and a new pass cannot hide a changed starting angle.
    run(size, 5);
    run(size + 1, 5);
    assert.deepEqual(solves, [0, 5]);
    run(size + 2, 0);
    assert.deepEqual(solves, [0, 5, 0]);
  }
});
