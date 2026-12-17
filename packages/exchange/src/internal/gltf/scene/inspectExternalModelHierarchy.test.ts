import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { inspectExternalModelHierarchy } from "./inspectExternalModelHierarchy";

describe("inspectExternalModelHierarchy", (): void => {
  test("keeps each node's parent at its source address, even when roots follow their descendants", (): void => {
    const parents: Array<number | undefined> = inspectExternalModelHierarchy([{}, { children: [0] }, {}, { children: [1] }]);
    assert.deepEqual(Array.from(parents), [1, 3, undefined, undefined]);
    assert.deepEqual(inspectExternalModelHierarchy([]), []);
  });

  test("walks a chain far deeper than a call stack and finds the cycle that closes it", (): void => {
    const count: number = 16_384;
    // Node i is the parent of node i − 1, so node i − 1's parent is i.
    const nodes: Array<{ children?: number[] }> = Array.from({ length: count }, (_: unknown, index: number): (typeof nodes)[number] =>
      index === 0 ? {} : { children: [index - 1] },
    );
    const parents: Array<number | undefined> = inspectExternalModelHierarchy(nodes);
    assert.equal(parents[0], 1);
    assert.equal(parents[count - 2], count - 1);
    assert.equal(parents[count - 1], undefined);
    nodes[0] = { children: [count - 1] };
    assert.throws((): ReturnType<typeof inspectExternalModelHierarchy> => inspectExternalModelHierarchy(nodes), { message: "nodes[0] belongs to a parent cycle." });
  });

  test("distinguishes repeated, multiply parented and cyclic links", (): void => {
    assert.throws((): ReturnType<typeof inspectExternalModelHierarchy> => inspectExternalModelHierarchy([{ children: [1, 1] }, {}]), {
      message: "nodes[0].children repeats node 1.",
    });
    assert.throws((): ReturnType<typeof inspectExternalModelHierarchy> => inspectExternalModelHierarchy([{ children: [2] }, { children: [2] }, {}]), {
      message: "nodes[2] has multiple parents 0 and 1.",
    });
    assert.throws((): ReturnType<typeof inspectExternalModelHierarchy> => inspectExternalModelHierarchy([{ children: [1] }, { children: [0] }]), {
      message: "nodes[0] belongs to a parent cycle.",
    });
    assert.throws((): ReturnType<typeof inspectExternalModelHierarchy> => inspectExternalModelHierarchy([{ children: [0] }]), {
      message: "nodes[0] belongs to a parent cycle.",
    });
  });

  test("finds a cycle reached from a branch that hangs below it", (): void => {
    // Node 0 hangs below the cycle 1 -> 2 -> 1.
    assert.throws((): ReturnType<typeof inspectExternalModelHierarchy> => inspectExternalModelHierarchy([{}, { children: [0, 2] }, { children: [1] }]), {
      message: "nodes[1] belongs to a parent cycle.",
    });
  });

  test("refuses a node that is not an object or children that are not a list", (): void => {
    assert.throws((): ReturnType<typeof inspectExternalModelHierarchy> => inspectExternalModelHierarchy([null]), { message: "nodes[0] must be an object." });
    assert.throws((): ReturnType<typeof inspectExternalModelHierarchy> => inspectExternalModelHierarchy([{ children: 1 }]), {
      message: "nodes[0].children must be an array.",
    });
  });
});
