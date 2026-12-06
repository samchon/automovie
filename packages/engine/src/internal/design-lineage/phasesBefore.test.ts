import type { IAutoMovieDesignPhase } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { phasesBefore } from "./phasesBefore";

function index(...phases: [string, string[]][]): Map<string, IAutoMovieDesignPhase> {
  return new Map(phases.map(([id, requires]): [string, IAutoMovieDesignPhase] => [id, { id, label: id, requires }]));
}

void test("collects strict prerequisites breadth-first, excluding the phase itself", (): void => {
  assert.deepEqual([...phasesBefore(index(["a", []], ["b", ["a"]], ["c", ["b", "a"]]), "c")], ["b", "a"]);
});

void test("keeps an undeclared prerequisite without walking it and terminates on a cycle", (): void => {
  assert.deepEqual([...phasesBefore(index(["a", ["ghost"]]), "a")], ["ghost"]);
  assert.deepEqual([...phasesBefore(index(["a", ["b"]], ["b", ["a"]]), "a")], ["b", "a"]);
});
