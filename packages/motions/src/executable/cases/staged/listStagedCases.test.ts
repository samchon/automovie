import type { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNLIKE_PEOPLE } from "../../../internal/test/people/UNLIKE_PEOPLE";
import { statesOutcome } from "../../../internal/test/staging/statesOutcome";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import type { IStagedCase } from "./IStagedCase";
import { inspectStages } from "./inspectStages";
import { listStagedCases } from "./listStagedCases";

describe("Uses of the acts", async (): Promise<void> => {
  const families: readonly string[] = listStagedCases.families();
  const cases: ReadonlyMap<string, readonly IStagedCase[]> = new Map(
    await Promise.all(families.map(async (family) => [family, await listStagedCases.family(family)] as const)),
  );
  const { compiler } = useStageCompiler();
  const inspected: AutoMovieCompiler = inspectStages(compiler);

  test("each has a name of its own", (): void => {
    const names: readonly string[] = [...cases.values()].flat().map(({ name }) => name);
    assert.deepEqual(names.filter((name, index) => names.indexOf(name) !== index), []);
  });

  test.each(families)("every case of the family %s states a contact, a goal, a way or a condition", (family): void => {
    const unfinished: readonly IStagedCase[] = withStageCompiler(inspected, () =>
      cases.get(family)!.filter((one) => !statesOutcome(one.stage(UNLIKE_PEOPLE[0]).statements)));
    assert.deepEqual(unfinished.map(({ name }) => name), []);
  });
});
