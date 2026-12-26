import type { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import * as path from "node:path";
import { describe, test } from "vitest";

import { UNLIKE_PEOPLE } from "../../../internal/test/people/UNLIKE_PEOPLE";
import { statesOutcome } from "../../../internal/test/staging/statesOutcome";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import type { IStagedCase } from "./IStagedCase";
import { inspectStages } from "./inspectStages";
import { listStagedCases } from "./listStagedCases";
import { listStagedPlays } from "./listStagedPlays";

/** Tests that a file may play: each may take 120 seconds, and a file is stopped after 960. The rest is left for its session. */
const MOST_PLAYS: number = 7;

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

  test("the integration files play a case of every family and each witness, none twice and none too many", async (): Promise<void> => {
    const played: listStagedPlays.IPlay[] = [];
    for (const suite of ["families", "witnesses"] as const)
      for (let file: number = 0; file < listStagedPlays.FILES[suite]; ++file) {
        const name: string = `stagedCases.${suite}.${String(file + 1).padStart(2, "0")}.integration.test.ts`;
        assert.ok(existsSync(path.join(__dirname, name)), `${name} is missing`);
        const plays: readonly listStagedPlays.IPlay[] = await listStagedPlays(suite, file, false);
        assert.ok(plays.length > 0 && plays.length <= MOST_PLAYS, `${name} plays ${plays.length}`);
        played.push(...plays);
      }
    const names: ReadonlySet<string> = new Set(played.map(({ name }) => name));
    assert.equal(names.size, played.length);
    const ones: ReadonlySet<string> = new Set(played.map(({ one }) => one.name));
    assert.deepEqual(families.filter((family) => !cases.get(family)!.some(({ name }) => ones.has(name))), []);
    for (const { name, people } of listStagedPlays.WITNESSES)
      for (const person of people) assert.ok(names.has(`${name} by ${person}`), `${name} by ${person}`);
  });
});
