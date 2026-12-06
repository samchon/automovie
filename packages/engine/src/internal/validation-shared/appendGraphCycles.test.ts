import type { IAutoMovieAppendGraphCycles } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { appendGraphCycles } from "./appendGraphCycles";

function node(id: string, ...links: string[]): IAutoMovieAppendGraphCycles.INodesItem {
  return { id, links, path: `$input.${id}`, value: id };
}

function cycles(nodes: IAutoMovieAppendGraphCycles.INodes): string[] {
  const collector: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  appendGraphCycles(nodes, "the graph must be acyclic", collector);
  return collector.items.map(({ path }) => path);
}

describe("appendGraphCycles", (): void => {
  test("each cycle is reported once, at the node the walk returns to", (): void => {
    assert.deepEqual(
      cycles([node("a", "b"), node("b", "c"), node("c", "a"), node("d", "a"), node("e", "missing"), node("f", "f")]),
      ["$input.a", "$input.f"],
    );
  });

  test("an acyclic chain and a diamond reach finished nodes without findings", (): void => {
    assert.deepEqual(cycles([node("a", "b"), node("b", "c"), node("c")]), []);
    assert.deepEqual(cycles([node("a", "b", "c"), node("b", "d"), node("c", "d"), node("d")]), []);
  });

  test("the finding carries the caller's message and the node's value", (): void => {
    const collector: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
    appendGraphCycles([{ id: "x", links: ["x"], path: "$g[0]", value: { id: "x" } }], "no loops", collector);
    assert.deepEqual(collector.items, [{ kind: "type", path: "$g[0]", expected: "no loops", value: { id: "x" }, severity: "error" }]);
  });
});
