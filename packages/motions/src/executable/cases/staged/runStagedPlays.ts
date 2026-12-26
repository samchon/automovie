import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { listStagedPlays } from "./listStagedPlays";

/**
 * Register the tests of one integration file: every play reaches all that its case states, but
 * for what the case itself says that no motion can reach.
 *
 * @param file Number of the file in its suite, counted from 0.
 */
export function runStagedPlays(suite: listStagedPlays.Suite, file: number): void {
  describe(`Uses of the acts, ${suite} ${file + 1} of ${listStagedPlays.FILES[suite]}`, async (): Promise<void> => {
    const plays: readonly listStagedPlays.IPlay[] = await listStagedPlays(suite, file);
    const { compiler } = useStageCompiler();

    test.each(plays.map((play) => [play.name, play] as const))("%s reaches what it states", (_, { one, person }): void => {
      const { misses = [], ...acts } = one.stage(person);
      const { report } = playActs({ ...acts, compiler: compiler() });
      const missed = report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met"));
      assert.deepEqual([...new Set(missed.map(({ statement }) => statement.path.join("/")))].sort(), [...misses].sort(), JSON.stringify(missed));
    });
  });
}
