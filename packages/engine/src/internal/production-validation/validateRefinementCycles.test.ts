import type { IAutoMovieScriptNode, IAutoMovieViolationCollector } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAuthoredScriptNode } from "./IAuthoredScriptNode";
import { validateRefinementCycles } from "./validateRefinementCycles";

function sink(): { items: unknown[][]; push: (...args: unknown[]) => void } {
  const items: unknown[][] = [];
  return { items, push: (...args: unknown[]): void => void items.push(args) };
}

function run(parents: [string, string | null][]): unknown[][] {
  const byId: Map<string, IAuthoredScriptNode> = new Map(
    parents.map(([id, parent], index) => [id, { index, node: { id, parent } as unknown as IAutoMovieScriptNode }]),
  );
  const out = sink();
  validateRefinementCycles(byId, out as unknown as IAutoMovieViolationCollector, "$n");
  return out.items;
}

describe("validateRefinementCycles", (): void => {
  test("a forest, or a parent outside the map, has no cycle", (): void => {
    assert.equal(run([["a", null], ["b", "a"], ["c", "b"], ["d", "ghost"]]).length, 0);
  });

  test("members name themselves and a tail names where it enters the cycle", (): void => {
    const items = run([["t", "a"], ["a", "b"], ["b", "a"]]);
    assert.deepEqual(items.map((item) => [item[1], item[3]]), [
      ["$n[0].parent", "a"],
      ["$n[1].parent", "a"],
      ["$n[2].parent", "b"],
    ]);
  });

  test("a later tail reaching a recorded cycle names the same entry", (): void => {
    const items = run([["a", "a"], ["u", "v"], ["v", "a"]]);
    assert.deepEqual(items.map((item) => item[3]), ["a", "a", "a"]);
  });
});
