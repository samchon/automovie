import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";
import { buildMeshQueryHierarchy } from "./buildMeshQueryHierarchy";
import { refitMeshQueryHierarchy } from "./refitMeshQueryHierarchy";

type Entry = IAutoMovieMeshQueryHierarchy.IEntry & { id: number };

function entry(id: number): Entry {
  return { id, low: [id, 0, 0], high: [id + 1, 1, 1], centre: [id + 0.5, 0.5, 0.5] };
}

describe("refitMeshQueryHierarchy", () => {
  test("keeps the topology and refits every box to the replaced entries", () => {
    const source = { type: "branch", low: [0, 0, 0], high: [3, 1, 1], left: { type: "leaf", low: [0, 0, 0], high: [2, 1, 1], triangles: [entry(0), entry(1)] }, right: { type: "leaf", low: [2, 0, 0], high: [3, 1, 1], triangles: [entry(2)] } } as IAutoMovieMeshQueryHierarchy<Entry>;
    const lifted = refitMeshQueryHierarchy(source, (e: Entry): Entry => ({ ...e, low: [e.low[0]!, 0, 10 * e.id], high: [e.high[0]!, 1, 10 * e.id + 1] }));
    assert.equal(lifted.type, "branch");
    if (lifted.type !== "branch" || lifted.left.type !== "leaf" || lifted.right.type !== "leaf") return;
    assert.deepEqual(lifted.left.triangles.map((e) => e.id), [0, 1]);
    assert.deepEqual([lifted.left.low, lifted.left.high], [[0, 0, 0], [2, 1, 11]]);
    assert.deepEqual([lifted.right.low, lifted.right.high], [[2, 0, 20], [3, 1, 21]]);
    assert.deepEqual([lifted.low, lifted.high], [[0, 0, 0], [3, 1, 21]]);
  });

  test("calls the replacement once per entry and leaves the source unchanged", () => {
    const entries: Entry[] = Array.from({ length: 30 }, (_, i: number) => entry(i));
    const source = buildMeshQueryHierarchy(entries.slice());
    let calls: number = 0;
    refitMeshQueryHierarchy(source, (e: Entry): Entry => (++calls, { ...e }));
    assert.equal(calls, 30);
    assert.deepEqual([source.low, source.high], [[0, 0, 0], [30, 1, 1]]);
  });

  test("clustered edits match a full rebuild and keep every leaf entry in original ordinal order", () => {
    const entries: Entry[] = Array.from({ length: 30 }, (_, i: number): Entry => ({ ...entry(i), id: i }));
    const source = buildMeshQueryHierarchy(entries.slice());
    const posed: Entry[] = entries.map((e, i) =>
      i >= 10 && i < 16
        ? { ...e, id: e.id, low: [e.low[0]!, e.low[1]! + 0.25, e.low[2]!], high: [e.high[0]!, e.high[1]! + 0.25, e.high[2]!], centre: [e.centre[0]!, e.centre[1]! + 0.25, e.centre[2]!] }
        : e);
    const refitted = refitMeshQueryHierarchy(source, (e: Entry): Entry => posed[e.id]!);
    const rebuilt = buildMeshQueryHierarchy(posed.slice());
    const flatten = (node: IAutoMovieMeshQueryHierarchy<Entry>): number[] =>
      node.type === "leaf" ? node.triangles.map((e) => e.id) : [...flatten(node.left), ...flatten(node.right)];
    const originalOrdinals: number[] = entries.map((e) => e.id);
    assert.deepEqual(flatten(source), originalOrdinals);
    assert.deepEqual(flatten(refitted), originalOrdinals);
    assert.deepEqual(flatten(rebuilt), originalOrdinals);
    assert.deepEqual([refitted.low, refitted.high], [rebuilt.low, rebuilt.high]);
    const collectLeaves = (node: IAutoMovieMeshQueryHierarchy<Entry>): [number[], number[]][] =>
      node.type === "leaf" ? [[node.low, node.high]] : [...collectLeaves(node.left), ...collectLeaves(node.right)];
    assert.deepEqual(collectLeaves(refitted), collectLeaves(rebuilt));
    // Every refitted leaf entry is the actual posed entry for its original ordinal, with no duplicates or omissions.
    const visitEntries = (node: IAutoMovieMeshQueryHierarchy<Entry>, expectedStart: number): number => {
      if (node.type === "leaf") {
        for (let k = 0; k < node.triangles.length; ++k) {
          const expected = posed[originalOrdinals[expectedStart + k]!]!;
          assert.equal(node.triangles[k], expected, `entry identity at ordinal ${expectedStart + k}`);
          assert.deepEqual(node.triangles[k], expected);
        }
        return expectedStart + node.triangles.length;
      }
      return visitEntries(node.right, visitEntries(node.left, expectedStart));
    };
    assert.equal(visitEntries(refitted, 0), originalOrdinals.length);
  });
});
