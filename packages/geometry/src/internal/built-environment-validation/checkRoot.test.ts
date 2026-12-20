
import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import { checkRoot } from "./checkRoot";

void test("requires a declared root with no parent", (): void => {
  const parents = new Map<string, string | null>([["base", null], ["door", "base"]]);
  const collector = new AutoMovieGeometryViolationCollector();
  checkRoot(parents, "base", "a", "unit root", collector);
  checkRoot(parents, "ghost", "b", "unit root", collector);
  checkRoot(parents, "door", "c", "unit root", collector);
  assert.deepEqual(collector.items.map((v) => [v.path, v.expected]), [
    ["b", 'unit root "ghost" does not resolve'],
    ["c", 'unit root "door" must have no parent'],
  ]);
});
