import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanPerformanceIndex } from "./IHumanPerformanceIndex";
import { createHumanPerformanceIndex } from "./createHumanPerformanceIndex";
import { findHumanPersonSlot } from "./findHumanPersonSlot";

test("reads a performer's declared slot from the index and -1 for an absent one", () => {
  const index: IHumanPerformanceIndex = createHumanPerformanceIndex();
  index.people.set("actor", 0);
  index.people.set("guest", 1);
  assert.equal(findHumanPersonSlot({ index }, "actor"), 0);
  assert.equal(findHumanPersonSlot({ index }, "guest"), 1);
  assert.equal(findHumanPersonSlot({ index }, "nobody"), -1);
});

test("reads only the index, never the cast", () => {
  const reads = { people: 0, index: 0 };
  const index: IHumanPerformanceIndex = createHumanPerformanceIndex();
  index.people.set("actor", 0);
  const state = {
    get people(): never[] {
      ++reads.people;
      return [];
    },
    get index(): IHumanPerformanceIndex {
      ++reads.index;
      return index;
    },
  };
  assert.equal(findHumanPersonSlot(state, "actor"), 0);
  assert.equal(findHumanPersonSlot(state, "nobody"), -1);
  assert.deepEqual(reads, { people: 0, index: 2 });
});
