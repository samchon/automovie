import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { inspectExternalModelHierarchy } from "./inspectExternalModelHierarchy";

function read(nodes: unknown[]): { parents: (number | undefined)[]; paths: string[] } {
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const parents: (number | undefined)[] = Array.from(inspectExternalModelHierarchy(nodes, findings));
  return { parents, paths: findings.map(({ path }): string => path) };
}

describe("inspectExternalModelHierarchy", (): void => {
  test("keeps each node's parent at its source address, even when roots follow their descendants", (): void => {
    assert.deepEqual(read([{}, { children: [0] }, {}, { children: [1] }]), { parents: [1, 3, undefined, undefined], paths: [] });
    assert.deepEqual(read([]), { parents: [], paths: [] });
  });

  test("walks a chain far deeper than a call stack and opens the cycle that closes it", (): void => {
    const count: number = 16_384;
    // Node i is the parent of node i − 1, so node i − 1's parent is i.
    const nodes: Array<{ children?: number[] }> = Array.from({ length: count }, (_: unknown, index: number): (typeof nodes)[number] =>
      index === 0 ? {} : { children: [index - 1] },
    );
    const { parents, paths } = read(nodes);
    assert.deepEqual([parents[0], parents[count - 2], parents[count - 1]], [1, count - 1, undefined]);
    assert.deepEqual(paths, []);
    nodes[0] = { children: [count - 1] };
    const opened = read(nodes);
    assert.deepEqual([opened.parents[0], opened.parents[count - 1]], [undefined, 0]);
    assert.deepEqual(opened.paths, ["nodes[0]"]);
  });

  test("keeps the first of repeated or several parents and opens a cycle", (): void => {
    assert.deepEqual(read([{ children: [1, 1] }, {}]), { parents: [undefined, 0], paths: ["nodes[0].children[1]"] });
    assert.deepEqual(read([{ children: [2] }, { children: [2] }, {}]), {
      parents: [undefined, undefined, 0],
      paths: ["nodes[1].children[0]"],
    });
    assert.deepEqual(read([{ children: [1] }, { children: [0] }]), { parents: [undefined, 0], paths: ["nodes[0]"] });
    assert.deepEqual(read([{ children: [0] }]), { parents: [undefined], paths: ["nodes[0]"] });
  });

  test("opens a cycle reached from a branch that hangs below it", (): void => {
    // Node 0 hangs below the cycle 1 -> 2 -> 1.
    assert.deepEqual(read([{}, { children: [0, 2] }, { children: [1] }]), { parents: [1, undefined, 1], paths: ["nodes[1]"] });
  });

  test("reads a node without children where the list or a child is none", (): void => {
    assert.deepEqual(read([null]), { parents: [undefined], paths: ["nodes[0]"] });
    assert.deepEqual(read([{ children: 1 }]), { parents: [undefined], paths: ["nodes[0].children"] });
    assert.deepEqual(read([{ children: [7, 1] }, {}]), { parents: [undefined, 0], paths: ["nodes[0].children[0]"] });
  });
});
