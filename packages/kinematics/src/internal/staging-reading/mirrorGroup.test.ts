import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingCycle,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { PERSON_LIFTS_STAGING } from "../test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";

const OTHER: IAutoMovieStagingCycle.ISymmetry = { body: "person", symmetry: "other-side" };
/** The left sole goes 0.1 m aside of the pelvis. */
const GOAL: IAutoMovieStagingStatement = (() => {
  const goal = goalOnPlace("steps", atMoment("start"), onBody("person", "left-sole"), { x: 0.1, y: -0.8, z: 0.2 });
  return { ...goal, aim: { ...goal.aim, in: onBody("person", "pelvis") } } as typeof goal;
})();

const read = (...statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStagingResult<IAutoMovieResolvedStaging, IAutoMovieResolvedStaging | null> =>
  readStaged({ ...PERSON_LIFTS_STAGING, end: { ...atMoment("start"), offset: 1 }, statements: [momentAt("start", 0), ...statements] });
const group = (symmetries: readonly IAutoMovieStagingCycle.ISymmetry[], ...statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStagingStatement =>
  ({ type: "group", id: `act${symmetries.length}`, statements, ...(symmetries.length === 0 ? {} : { symmetries }) });
/** The frames and the wanted place of the goal, which are what a side changes. */
const goalOf = (staging: IAutoMovieResolvedStaging) => {
  const { statement, frames } = staging.statements.find((one) => one.statement.type === "goal")!;
  assert.ok(statement.type === "goal" && statement.aim.type === "frame");
  return { frames, hold: statement.aim.hold };
};

test("a group is read through a symmetry as a member of a cycle is", (): void => {
  const plain = goalOf(acceptStaged(read(group([], GOAL))));
  const mirrored = goalOf(acceptStaged(read(group([OTHER], GOAL))));
  const cycled = goalOf(acceptStaged(read({
    type: "cycle", id: "once", from: atMoment("start"), until: { type: "passes", count: 1 }, period: { prefers: 1 },
    members: [{ phase: 0, symmetries: [OTHER], statements: [GOAL] }],
  })));
  assert.notDeepEqual(mirrored, plain);
  assert.deepEqual(mirrored, cycled);
  // Without the field the group says nothing beside its statements.
  assert.deepEqual(plain, goalOf(acceptStaged(read(GOAL))));
});

test("a group within another one takes both symmetries, so the same one twice gives the first side back", (): void => {
  const plain = goalOf(acceptStaged(read(GOAL)));
  assert.deepEqual(goalOf(acceptStaged(read(group([OTHER], group([OTHER, OTHER], GOAL))))), goalOf(acceptStaged(read(group([OTHER], GOAL)))));
  assert.deepEqual(goalOf(acceptStaged(read(group([OTHER, OTHER], GOAL)))), plain);
});

test("a symmetry that the body does not have is named at the group, and what is read through it does not go to the stated side", (): void => {
  const answer = read(group([{ body: "person", symmetry: "upside-down" }], GOAL));
  assert.ok(!answer.success);
  // Findings stand in the order of the text, where the statements of this group come first.
  assert.deepEqual(answer.errors.map(({ kind, segments, value }) => [kind, segments.join("."), value]), [
    ["reference", "statements.1.statements.0.symmetry", "upside-down"],
    ["reference", "statements.1.symmetries.0.symmetry", "upside-down"],
  ]);
  assert.ok(answer.value !== null && answer.value.statements.every(({ statement }) => statement.type !== "goal"));
});
