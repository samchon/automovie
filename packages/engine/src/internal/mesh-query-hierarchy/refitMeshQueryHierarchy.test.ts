import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
});
