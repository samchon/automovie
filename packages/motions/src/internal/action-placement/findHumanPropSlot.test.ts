import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanPerformanceIndex } from "./IHumanPerformanceIndex";
import { createHumanPerformanceIndex } from "./createHumanPerformanceIndex";
import { findHumanPropSlot } from "./findHumanPropSlot";

test("reads a declared prop's slot from the index and -1 for an undeclared one", () => {
  const index: IHumanPerformanceIndex = createHumanPerformanceIndex();
  index.props.set("cup", 0);
  index.props.set("saucer", 3);
  assert.equal(findHumanPropSlot({ index }, "cup"), 0);
  assert.equal(findHumanPropSlot({ index }, "saucer"), 3);
  assert.equal(findHumanPropSlot({ index }, "spoon"), -1);
});

test("resolves 64 lookups over 32 props without reading any prop's subject", () => {
  let reads: number = 0;
  const props = Array.from({ length: 32 }, (_, slot: number) => ({
    prop: {
      get subject(): string {
        ++reads;
        return `prop-${slot}`;
      },
    },
  }));
  const index: IHumanPerformanceIndex = createHumanPerformanceIndex();
  for (let slot: number = 0; slot < 32; ++slot) index.props.set(`prop-${slot}`, slot);
  for (let query: number = 0; query < 64; ++query)
    assert.equal(findHumanPropSlot({ index }, `prop-${query % 32}`), query % 32);
  assert.equal(reads, 0);

  // The former lookup scanned the declared props for each query: the uniform
  // queries above compare 2 × (1 + 2 + … + 32) = 1,056 subjects.
  for (let query: number = 0; query < 64; ++query)
    props.findIndex(
      ({ prop }): boolean =>
        prop.subject === `prop-${query % 32}`,
    );
  assert.equal(reads, 1_056);
});
