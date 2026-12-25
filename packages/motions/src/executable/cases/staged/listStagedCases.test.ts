import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import * as path from "node:path";
import { describe, test } from "vitest";

import type { IStagedCase } from "./IStagedCase";
import { listStagedCases } from "./listStagedCases";
import { runStagedCasesBucket } from "./runStagedCasesBucket";

/** The share of the cases that this run plays, as `1/8` in `MOTION_CASE_SHARD`. Absent, all of them. */
const [SHARD = 1, SHARDS = 1]: readonly number[] = (process.env.MOTION_CASE_SHARD ?? "1/1").split("/").map(Number);

describe("Uses of the acts", async (): Promise<void> => {
  const cases: readonly IStagedCase[] = await listStagedCases();

  test("each has a name of its own", (): void => {
    assert.deepEqual(cases.map(({ name }) => name).filter((name, index, all) => all.indexOf(name) !== index), []);
  });

  test("the shard names a share of them", (): void => {
    assert.ok(Number.isInteger(SHARD) && Number.isInteger(SHARDS) && SHARD >= 1 && SHARD <= SHARDS, process.env.MOTION_CASE_SHARD);
  });

  test("static parallel buckets partition every staged case family with no omissions or duplicates", async (): Promise<void> => {
    const allFamilies: readonly string[] = listStagedCases.families();
    const bucketedFamilies: string[] = [];
    const bucketedNames: string[] = [];
    for (let bucket: number = 0; bucket < runStagedCasesBucket.BUCKETS; ++bucket) {
      const file: string = path.join(__dirname, `stagedCases.${String(bucket + 1).padStart(2, "0")}.test.ts`);
      assert.ok(existsSync(file), `missing static bucket test file ${file}`);
      bucketedFamilies.push(...listStagedCases.familiesInBucket(bucket, runStagedCasesBucket.BUCKETS));
      bucketedNames.push(...(await listStagedCases.bucket(bucket, runStagedCasesBucket.BUCKETS)).map(({ name }) => name));
    }
    assert.deepEqual([...bucketedFamilies].sort(), [...allFamilies]);
    assert.equal(new Set(bucketedFamilies).size, allFamilies.length);
    assert.deepEqual([...bucketedNames].sort(), cases.map(({ name }) => name).sort());
    assert.equal(bucketedNames.length, cases.length);

    // Every named cross-proportion and outcome witness exists in the discovered staged cases.
    const discovered: ReadonlySet<string> = new Set(bucketedNames);
    for (const witness of [
      ...runStagedCasesBucket.CROSS_PROPORTION_CASES,
      ...runStagedCasesBucket.OUTCOME_WITNESS_CASES,
    ]) {
      assert.ok(discovered.has(witness), `missing witness staged case ${witness}`);
    }
  });
});
