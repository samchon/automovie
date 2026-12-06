import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { inspectExternalModelHierarchy } from "./inspectExternalModelHierarchy";

describe("inspectExternalModelHierarchy", (): void => {
  test("keeps each node's parent at its source address, even when roots follow their descendants", (): void => {
    const parents: Array<number | undefined> = inspectExternalModelHierarchy([{}, { children: [0] }, {}, { children: [1] }]);
    assert.deepEqual(Array.from(parents), [1, 3, undefined, undefined]);
    assert.deepEqual(inspectExternalModelHierarchy([]), []);
  });

  test("distinguishes repeated, multiply parented and cyclic links", (): void => {
    assert.throws(() => inspectExternalModelHierarchy([{ children: [1, 1] }, {}]), {
      message: "nodes[0].children repeats node 1.",
    });
    assert.throws(() => inspectExternalModelHierarchy([{ children: [2] }, { children: [2] }, {}]), {
      message: "nodes[2] has multiple parents 0 and 1.",
    });
    assert.throws(() => inspectExternalModelHierarchy([{ children: [1] }, { children: [0] }]), {
      message: "nodes[0] belongs to a parent cycle.",
    });
    assert.throws(() => inspectExternalModelHierarchy([{ children: [0] }]), {
      message: "nodes[0] belongs to a parent cycle.",
    });
  });

  test("finds a cycle reached from a branch that hangs below it", (): void => {
    // Node 0 hangs below the cycle 1 -> 2 -> 1.
    assert.throws(() => inspectExternalModelHierarchy([{}, { children: [0, 2] }, { children: [1] }]), {
      message: "nodes[1] belongs to a parent cycle.",
    });
  });

  test("refuses a node that is not an object or children that are not a list", (): void => {
    assert.throws(() => inspectExternalModelHierarchy([null]), { message: "nodes[0] must be an object." });
    assert.throws(() => inspectExternalModelHierarchy([{ children: 1 }]), {
      message: "nodes[0].children must be an array.",
    });
  });
});
