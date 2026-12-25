import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { UNLIKE_PEOPLE } from "../../../internal/test/people/UNLIKE_PEOPLE";
import { playActs } from "../../../internal/test/staging/playActs";
import { statesOutcome } from "../../../internal/test/staging/statesOutcome";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import type { IStagedCase } from "./IStagedCase";
import { listStagedCases } from "./listStagedCases";

/** The share of the cases that this run plays, as `1/8` in `MOTION_CASE_SHARD`. Absent, all of them. */
const [SHARD = 1, SHARDS = 1]: readonly number[] = (process.env.MOTION_CASE_SHARD ?? "1/1").split("/").map(Number);

/**
 * Register the staged-case Vitest suite for one deterministic parallel bucket of families.
 *
 * Each bucket runs in its own static Vitest test file so workers execute all staged cases in
 * parallel while sharing one lifecycle-owned `AutoMovieCompiler` session per bucket.
 */
export function runStagedCasesBucket(bucket: number, buckets: number = runStagedCasesBucket.BUCKETS): void {
  describe(`Uses of the acts (${bucket + 1}/${buckets})`, async (): Promise<void> => {
    const cases: readonly IStagedCase[] = await listStagedCases.bucket(bucket, buckets);
    const played: readonly IStagedCase[] = cases.filter((_, index) => index % SHARDS === SHARD - 1);
    const { compiler } = useStageCompiler();
    const staged: Map<string, IStagedCase.IStage> = new Map();

    const stageOf = (one: IStagedCase, person: IStagedCase.PersonName): IStagedCase.IStage => {
      const key: string = `${one.name}\0${person}`;
      const kept: IStagedCase.IStage | undefined = staged.get(key);
      if (kept !== undefined) return kept;
      const built: IStagedCase.IStage = one.stage(person);
      staged.set(key, built);
      return built;
    };

    afterAll((): void => {
      staged.clear();
    });

    test("none is unfinished, without a contact, a goal, a way or a condition", (): void => {
      assert.deepEqual(played.filter((one) => !statesOutcome(stageOf(one, UNLIKE_PEOPLE[0]!).statements)).map(({ name }) => name), []);
    });

    test.each(played.map((one) => [one.name, one] as const))("%s reaches what it states with unlike people", (_, one): void => {
      try {
        // A case that names everybody in it is the same for all of them.
        const unique: [person: IStagedCase.PersonName, stage: IStagedCase.IStage][] = [];
        for (const person of UNLIKE_PEOPLE) {
          const stage: IStagedCase.IStage = stageOf(one, person);
          const existing: number = unique.findIndex(([, kept]) => sameStage(kept, stage));
          if (existing >= 0) unique[existing] = [person, stage];
          else unique.push([person, stage]);
          if (one.stage.length === 0) break;
        }
        const plays = unique.map(([person, { misses = [], ...acts }]) => {
          const { report } = playActs({ ...acts, compiler: compiler() });
          const missed = report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met"));
          return { person, misses: [...misses].sort(), missed, names: [...new Set(missed.map(({ statement }) => statement.path.join("/")))].sort() };
        });
        assert.deepEqual(
          plays.map(({ person, names }) => ({ person, names })), plays.map(({ person, misses }) => ({ person, names: misses })),
          JSON.stringify(plays.map(({ person, missed }) => ({ person, missed }))),
        );
      } finally {
        for (const person of UNLIKE_PEOPLE) staged.delete(`${one.name}\0${person}`);
      }
    });
  });
}
export namespace runStagedCasesBucket {
  /** Number of static parallel staged-case bucket test files (`stagedCases.01.test.ts` .. `stagedCases.12.test.ts`). */
  export const BUCKETS: number = 12;
}

/** Structural equality of two compiled case stages, checking small fields first to avoid serializing megabytes of statements. */
function sameStage(a: IStagedCase.IStage, b: IStagedCase.IStage): boolean {
  return a.seconds === b.seconds &&
    sameData(a.misses, b.misses) &&
    sameData(a.declarations, b.declarations) &&
    sameData(a.bodies, b.bodies) &&
    sameData(a.statements, b.statements) &&
    sameData(a.report, b.report);
}

/** Exact structural equality on plain stage data (skipping `undefined` object properties as JSON does). */
function sameData(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a === "number" && typeof b === "number") return a === b;
  if (typeof a !== "object" || a === null || typeof b !== "object" || b === null) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let index: number = 0; index < a.length; ++index)
      if (!sameData(a[index], b[index])) return false;
    return true;
  }
  if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
    if (!ArrayBuffer.isView(a) || !ArrayBuffer.isView(b) || a.byteLength !== b.byteLength || a.constructor !== b.constructor) return false;
    const left = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    const right = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
    for (let index: number = 0; index < left.length; ++index)
      if (left[index] !== right[index]) return false;
    return true;
  }
  const left = a as Readonly<Record<string, unknown>>;
  const right = b as Readonly<Record<string, unknown>>;
  let leftCount: number = 0;
  for (const key in left) {
    if (!Object.prototype.hasOwnProperty.call(left, key)) continue;
    const value: unknown = left[key];
    if (value === undefined) continue;
    leftCount++;
    if (!Object.prototype.hasOwnProperty.call(right, key) || !sameData(value, right[key])) return false;
  }
  let rightCount: number = 0;
  for (const key in right) {
    if (Object.prototype.hasOwnProperty.call(right, key) && right[key] !== undefined) rightCount++;
  }
  return leftCount === rightCount;
}
