import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IContactIslandGroup } from "./IContactIslandGroup";
import { mergeContactIslandGroups } from "./mergeContactIslandGroups";

describe("mergeContactIslandGroups", () => {
  test("merges island streams by ascending time, breaks ties by striker id, and keeps mutual stops paired", () => {
    const islandA: IContactIslandGroup[] = [
      {
        time: 0.5,
        strikerId: "w-b",
        events: [
          { weapon: "w-b", against: "t1", time: 0.5 },
          { weapon: "t1-arm", against: "s1", time: 0.5 },
        ],
      },
      {
        time: 1.2,
        strikerId: "w-z",
        events: [{ weapon: "w-z", against: "t2", time: 1.2 }],
      },
    ];
    const islandB: IContactIslandGroup[] = [
      {
        time: 0.5,
        strikerId: "w-a",
        events: [{ weapon: "w-a", against: "t3", time: 0.5 }],
      },
      {
        time: 0.8,
        strikerId: "w-c",
        events: [{ weapon: "w-c", against: "t4", time: 0.8 }],
      },
    ];
    assert.deepEqual(mergeContactIslandGroups([islandA, islandB]), [
      { weapon: "w-a", against: "t3", time: 0.5 },
      { weapon: "w-b", against: "t1", time: 0.5 },
      { weapon: "t1-arm", against: "s1", time: 0.5 },
      { weapon: "w-c", against: "t4", time: 0.8 },
      { weapon: "w-z", against: "t2", time: 1.2 },
    ]);
  });

  test("returns empty for zero streams and flattens one stream directly", () => {
    assert.deepEqual(mergeContactIslandGroups([]), []);
    const only: IContactIslandGroup[] = [
      {
        time: 0.2,
        strikerId: "x",
        events: [{ weapon: "x", against: "y", time: 0.2 }],
      },
    ];
    assert.deepEqual(mergeContactIslandGroups([only]), [
      { weapon: "x", against: "y", time: 0.2 },
    ]);
  });
});
