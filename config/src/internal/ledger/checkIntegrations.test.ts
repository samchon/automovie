import assert from "node:assert/strict";
import { test } from "vitest";

import type { IUnitRow } from "./IUnitRow";
import { checkIntegrations } from "./checkIntegrations";

test("integration coverage distinguishes equal names and requires every file and ID once", (): void => {
  const file: string = "src/contact.integration.test.ts";
  const required: Map<string, string[]> = new Map([[file, ["a", "b"]]]);
  const selected: IUnitRow = { file, state: "not run" };
  const first: IUnitRow = { file, test: "contact", id: "a", state: "passed" };
  const second: IUnitRow = { ...first, id: "b" };
  const end: IUnitRow = { file, state: "passed" };
  const log: string[] = [];
  function record(line: string): void {
    log.push(line);
  }
  checkIntegrations(required, [
    selected, second, { file: "src/other.test.ts", state: "skipped" }, first, end,
  ], record);
  assert.deepEqual(log, ["Integration: 1 files, 2 of 2 collected tests passed."]);
  assert.throws((): void => checkIntegrations(required, [], record), /selected 0/u);
  assert.throws((): void => checkIntegrations(required, [selected, first, end], record), /lacks results for b/u);
  assert.throws((): void => checkIntegrations(required, [selected, first, first, end], record), /repeated result/u);
  assert.throws((): void => checkIntegrations(required, [selected, first, second], record), /finished 0/u);
  assert.throws((): void => checkIntegrations(new Map([[file, []]]), [selected, end], record), /no tests/u);
  for (const state of ["skipped", "not run", "not finished", "failed"] as const)
    assert.throws(
      (): void => checkIntegrations(required, [selected, first, { ...second, state }, end], record),
      new RegExp(state, "u"),
    );
});
