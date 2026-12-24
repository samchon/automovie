import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playActs } from "../../../internal/test/staging/playActs";
import type { IStagedCase } from "./IStagedCase";
import { listStagedCases } from "./listStagedCases";

const CASES: readonly IStagedCase[] = listStagedCases();

describe("Uses of the acts", (): void => {
  test("each has a name of its own", (): void => {
    assert.deepEqual(CASES.map(({ name }) => name).filter((name, index, all) => all.indexOf(name) !== index), []);
  });

  test.each(CASES.map((one) => [one.name, one] as const))("%s reaches what it states", (_, { stage }): void => {
    const { misses = [], ...acts } = stage();
    const { report } = playActs(acts);
    const missed: ReadonlySet<string> = new Set(report.statements.flatMap(({ statement, answers }) =>
      (answers.some(({ outcome }) => outcome.type !== "met") ? [statement.path.join("/")] : [])));
    assert.deepEqual([...missed].sort(), [...misses].sort(), JSON.stringify(report.statements.filter(({ statement }) => missed.has(statement.path.join("/")))));
  });
});
