import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNLIKE_PEOPLE } from "../../../internal/test/people/UNLIKE_PEOPLE";
import { playActs } from "../../../internal/test/staging/playActs";
import type { IStagedCase } from "./IStagedCase";
import { listStagedCases } from "./listStagedCases";

const CASES: readonly IStagedCase[] = listStagedCases();

/** The share of the cases that this run plays, as `1/8` in `MOTION_CASE_SHARD`. Absent, all of them. */
const [SHARD = 1, SHARDS = 1]: readonly number[] = (process.env.MOTION_CASE_SHARD ?? "1/1").split("/").map(Number);
const PLAYED: readonly IStagedCase[] = CASES.filter((_, index) => index % SHARDS === SHARD - 1);

describe("Uses of the acts", (): void => {
  test("each has a name of its own", (): void => {
    assert.deepEqual(CASES.map(({ name }) => name).filter((name, index, all) => all.indexOf(name) !== index), []);
  });

  test("the shard names a share of them", (): void => {
    assert.ok(Number.isInteger(SHARD) && Number.isInteger(SHARDS) && SHARD >= 1 && SHARD <= SHARDS, process.env.MOTION_CASE_SHARD);
  });

  test.each(PLAYED.map((one) => [one.name, one] as const))("%s reaches what it states with unlike people", (_, one): void => {
    // A case that names everybody in it is the same for both.
    const stages: ReadonlyMap<string, readonly [person: string, stage: IStagedCase.IStage]> = new Map(UNLIKE_PEOPLE.map((person) => {
      const stage: IStagedCase.IStage = one.stage(person);
      return [JSON.stringify(stage), [person, stage]];
    }));
    const played = [...stages.values()].map(([person, { misses = [], ...acts }]) => {
      const { report } = playActs(acts);
      const missed = report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met"));
      return { person, misses: [...misses].sort(), missed, names: [...new Set(missed.map(({ statement }) => statement.path.join("/")))].sort() };
    });
    assert.deepEqual(
      played.map(({ person, names }) => ({ person, names })), played.map(({ person, misses }) => ({ person, names: misses })),
      JSON.stringify(played.map(({ person, missed }) => ({ person, missed }))),
    );
  });
});
