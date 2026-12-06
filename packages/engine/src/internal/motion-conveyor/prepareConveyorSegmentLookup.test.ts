import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IConveyorSegmentLookup } from "./IConveyorSegmentLookup";
import { prepareConveyorSegmentLookup } from "./prepareConveyorSegmentLookup";

describe("prepareConveyorSegmentLookup", () => {
  const starts: readonly number[] = [0, 1, 6, 7, 12];
  const lookup: IConveyorSegmentLookup = prepareConveyorSegmentLookup(
    starts.length,
    (index: number): number => starts[index]!,
  );

  test("finds the last segment that starts at or before a station", () => {
    assert.deepEqual(
      [0, 0.5, 1, 5.999, 6, 6.5, 7, 11.75, 12, 21.9].map(lookup.find),
      [0, 0, 1, 1, 2, 2, 3, 3, 4, 4],
    );
  });

  test("walks on from every earlier answer to the index the search finds", () => {
    for (const station of [0, 0.5, 1, 6, 6.5, 7, 12, 21.9]) {
      const found: number = lookup.find(station);
      for (let from: number = 0; from <= found; ++from)
        assert.equal(lookup.advance(from, station), found);
    }
  });
});
