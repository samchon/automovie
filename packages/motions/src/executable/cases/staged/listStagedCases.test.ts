import type { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNLIKE_PEOPLE } from "../../../internal/test/people/UNLIKE_PEOPLE";
import { misnamed } from "../../../internal/test/staging/misnamed";
import { stageMoments } from "../../../internal/test/staging/stageMoments";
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
    const names = new Set<string>();
    const repeated: string[] = [];
    for (const family of cases.values())
      for (const { name } of family)
        if (names.has(name)) repeated.push(name);
        else names.add(name);
    assert.deepEqual(repeated, []);
  });

  test.each(families)("every case of the family %s states a contact, a goal, a way or a condition, and names what is in reach", (family): void => {
    const read = withStageCompiler(inspected, () => cases.get(family)!.map(({ name, stage }) => {
      const { statements, seconds } = stage(UNLIKE_PEOPLE[0]);
      return { name, finished: statesOutcome(statements), faults: [...new Set(misnamed([...stageMoments(seconds), ...statements]))] };
    }));
    assert.deepEqual(read.filter(({ finished }) => !finished).map(({ name }) => name), []);
    assert.deepEqual(read.filter(({ faults }) => faults.length > 0).map(({ name, faults }) => [name, faults]), []);
  });
});
