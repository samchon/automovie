import type { IAutoMovieBuiltBoundary } from "@automovie/interface";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { citedBoundaries } from "./citedBoundaries";

const BOUNDARIES: Map<string, IAutoMovieBuiltBoundary> = new Map([
  ["wall", { id: "wall", spaces: ["bath", "hall"] } as IAutoMovieBuiltBoundary],
  ["far", { id: "far", spaces: ["hall"] } as IAutoMovieBuiltBoundary],
]);

void test("resolves the cited boundaries and reports each bad citation at its index", (): void => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  const resolved: Set<string> = citedBoundaries({
    cited: ["wall", "ghost", "wall", "far"],
    zoneSpace: "bath",
    boundaries: BOUNDARIES,
    path: "p",
    label: "membrane boundary",
    out,
  });
  assert.deepEqual([...resolved], ["wall", "far"]);
  assert.deepEqual(
    out.items.map(({ path, expected }): string[] => [path, expected]),
    [
      ["p[1]", 'membrane boundary "ghost" does not resolve'],
      ["p[2]", 'membrane boundary "wall" is declared twice'],
      ["p[3]", 'membrane boundary "far" does not bound zone space "bath"'],
    ],
  );
});
