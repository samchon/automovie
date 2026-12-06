import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IDegreeHeap } from "./IDegreeHeap";
import { repairDegreeHeap } from "./repairDegreeHeap";

describe("repairDegreeHeap", () => {
  test("sinks a key below a child of lower degree", () => {
    const queue: IDegreeHeap = {
      heap: [0, 1, 2],
      degrees: Int32Array.from([3, 1, 2]),
      positions: Int32Array.from([0, 1, 2]),
    };
    repairDegreeHeap(queue, 0, false);
    assert.deepEqual(queue.heap, [1, 0, 2]);
    assert.deepEqual(Array.from(queue.positions), [1, 0, 2]);
  });

  test("raises a key whose degree dropped below its parent's", () => {
    const queue: IDegreeHeap = {
      heap: [0, 1, 2],
      degrees: Int32Array.from([1, 2, 0]),
      positions: Int32Array.from([0, 1, 2]),
    };
    repairDegreeHeap(queue, 2, true);
    assert.deepEqual(queue.heap, [2, 1, 0]);
    assert.deepEqual(Array.from(queue.positions), [2, 1, 0]);
  });

  test("does not raise during construction", () => {
    const queue: IDegreeHeap = {
      heap: [0, 1, 2],
      degrees: Int32Array.from([1, 2, 0]),
      positions: Int32Array.from([0, 1, 2]),
    };
    repairDegreeHeap(queue, 2, false);
    assert.deepEqual(queue.heap, [0, 1, 2]);
  });
});
