import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { appendOwnership } from "./appendOwnership";
import { parentsOf } from "./parentsOf";

void test("reports a record whose topmost ancestor is no unit root", (): void => {
  const records = [
    { id: "house", parent: null }, { id: "wall", parent: "house" },
    { id: "shed", parent: null }, { id: "door", parent: "shed" },
  ];
  const collector = new AutoMovieEngineViolationCollector();
  appendOwnership(records, parentsOf(records), new Set(["house"]), "$input.elements", "element", "root", collector);
  assert.deepEqual(collector.items.map((v) => v.path), ["$input.elements[2].parent", "$input.elements[3].parent"]);
  assert.equal(collector.items[1]!.expected, 'element "door" belongs to no building unit; its topmost element "shed" must be declared as some building unit\'s root');
});

void test("skips dangling and cyclic ancestry, which is reported elsewhere", (): void => {
  const records = [{ id: "a", parent: "ghost" }, { id: "b", parent: "c" }, { id: "c", parent: "b" }];
  const collector = new AutoMovieEngineViolationCollector();
  appendOwnership(records, parentsOf(records), new Set<string>(), "p", "element", "root", collector);
  assert.deepEqual(collector.items, []);
});
