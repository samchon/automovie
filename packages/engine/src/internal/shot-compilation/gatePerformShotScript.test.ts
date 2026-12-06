import type { IAutoMovieEnginePerformShotGateContext, IAutoMovieScript } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { gatePerformShotScript } from "./gatePerformShotScript";

function run(ids: string[], beat: string) {
  const items: [unknown, unknown][] = [];
  const context = {
    performance: { beat },
    out: { push: (_: unknown, path: unknown, __: unknown, value: unknown): void => void items.push([path, value]) },
  } as unknown as Pick<IAutoMovieEnginePerformShotGateContext, "out" | "performance">;
  const beats = ids.map((id, order) => ({ id, order })) as unknown as IAutoMovieScript["beats"];
  return { items, found: gatePerformShotScript(context, { beats }), beats };
}

describe("gatePerformShotScript", (): void => {
  test("returns the performed beat", (): void => {
    const { items, found, beats } = run(["open", "duel"], "duel");
    assert.deepEqual(items, []);
    assert.equal(found, beats[1]);
  });

  test("reports each later repeat of an id and returns the first match", (): void => {
    const { items, found, beats } = run(["duel", "open", "duel", "duel"], "duel");
    assert.deepEqual(items, [
      ["$script.beats[2].id", "duel"],
      ["$script.beats[3].id", "duel"],
    ]);
    assert.equal(found, beats[0]);
  });

  test("an unscripted beat is not found", (): void => {
    assert.equal(run(["open"], "duel").found, undefined);
  });
});
