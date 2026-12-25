import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { UNLIKE_PEOPLE } from "../../../internal/test/people/UNLIKE_PEOPLE";
import { playActs } from "../../../internal/test/staging/playActs";
import { statesOutcome } from "../../../internal/test/staging/statesOutcome";
import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import type { IStagedCase } from "./IStagedCase";
import { listStagedCases } from "./listStagedCases";

/** The share of the cases that this run plays, as `1/8` in `MOTION_CASE_SHARD`. Absent, all of them. */
const [SHARD = 1, SHARDS = 1]: readonly number[] = (process.env.MOTION_CASE_SHARD ?? "1/1").split("/").map(Number);

describe("Uses of the acts", async (): Promise<void> => {
  const cases: readonly IStagedCase[] = await listStagedCases();
  const played: readonly IStagedCase[] = cases.filter((_, index) => index % SHARDS === SHARD - 1);
  let compiler: AutoMovieCompiler | undefined;
  const staged: Map<string, IStagedCase.IStage> = new Map();

  const stageOf = (one: IStagedCase, person: IStagedCase.PersonName): IStagedCase.IStage => {
    const key: string = `${one.name}\0${person}`;
    const kept: IStagedCase.IStage | undefined = staged.get(key);
    if (kept !== undefined) return kept;
    const built: IStagedCase.IStage = withStageCompiler(compiler!, () => one.stage(person));
    staged.set(key, built);
    return built;
  };

  beforeAll((): void => {
    compiler = new AutoMovieCompiler();
  });

  afterAll((): void => {
    staged.clear();
    compiler?.close();
    compiler = undefined;
  });

  test("each has a name of its own", (): void => {
    assert.deepEqual(cases.map(({ name }) => name).filter((name, index, all) => all.indexOf(name) !== index), []);
  });

  test("the shard names a share of them", (): void => {
    assert.ok(Number.isInteger(SHARD) && Number.isInteger(SHARDS) && SHARD >= 1 && SHARD <= SHARDS, process.env.MOTION_CASE_SHARD);
  });

  test("none is unfinished, without a contact, a goal, a way or a condition", (): void => {
    assert.deepEqual(played.filter((one) => !statesOutcome(stageOf(one, UNLIKE_PEOPLE[0]!).statements)).map(({ name }) => name), []);
  });

  test.each(played.map((one) => [one.name, one] as const))("%s reaches what it states with unlike people", (_, one): void => {
    // A case that names everybody in it is the same for all of them.
    const stages: ReadonlyMap<string, readonly [person: string, stage: IStagedCase.IStage]> = new Map(UNLIKE_PEOPLE.map((person) => {
      const stage: IStagedCase.IStage = stageOf(one, person);
      return [JSON.stringify(stage), [person, stage]];
    }));
    const plays = [...stages.values()].map(([person, { misses = [], ...acts }]) => {
      const { report } = playActs({ ...acts, compiler: compiler! });
      const missed = report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met"));
      return { person, misses: [...misses].sort(), missed, names: [...new Set(missed.map(({ statement }) => statement.path.join("/")))].sort() };
    });
    assert.deepEqual(
      plays.map(({ person, names }) => ({ person, names })), plays.map(({ person, misses }) => ({ person, names: misses })),
      JSON.stringify(plays.map(({ person, missed }) => ({ person, missed }))),
    );
  });
});
