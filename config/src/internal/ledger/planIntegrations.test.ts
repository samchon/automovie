import assert from "node:assert/strict";
import { test } from "vitest";

import { FILE_LIMIT_MS } from "./FILE_LIMIT_MS";
import type { IIntegrationRun } from "./IIntegrationRun";
import { RUN_LIMIT_MS } from "./RUN_LIMIT_MS";
import { planIntegrations } from "./planIntegrations";
import { takeShard } from "./takeShard";

test("every integration file plays in exactly one run, and no run can outlast its limit", (): void => {
  const members: ReadonlyMap<string, readonly string[]> = new Map([0, 1, 8, 9, 10, 40].map((count) =>
    [`member-${count}`, Array.from({ length: count }, (_, i) => `src/${i}.integration.test.ts`)]));
  for (const workers of [1, 3]) {
    const runs: IIntegrationRun[] = planIntegrations(members, workers);
    for (const [member, files] of members) {
      const shares: string[][] = runs.filter((run) => run.member === member).map(({ shard }) => takeShard(files, shard));
      assert.deepEqual(shares.flat().sort(), [...files].sort(), `${member} by ${workers}`);
      for (const share of shares) {
        assert.ok(share.length > 0);
        assert.ok(Math.ceil(share.length / workers) * FILE_LIMIT_MS <= RUN_LIMIT_MS, `${member} by ${workers}`);
      }
    }
  }
});

test("a share that names none of the files' parts is refused", (): void => {
  for (const shard of ["", "1", "0/2", "3/2", "1/0", "1/2/3", "-1/2"])
    assert.throws((): string[] => takeShard(["src/a.integration.test.ts"], shard), /share of the files/u, shard);
});
