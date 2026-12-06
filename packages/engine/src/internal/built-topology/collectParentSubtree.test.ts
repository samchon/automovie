import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { collectParentSubtree } from "./collectParentSubtree";

describe("collectParentSubtree", () => {
  test("visits deduplicated roots and descendants in breadth-first declaration order", () => {
    const nodes = [
      { id: "room", parent: "house" },
      { id: "hall", parent: "house" },
      { id: "closet", parent: "hall" },
      { id: "desk", parent: "room" },
      { id: "shed", parent: null },
    ];
    assert.deepEqual(collectParentSubtree(nodes, ["house", "house", "attic"]), [
      "house",
      "attic",
      "room",
      "hall",
      "desk",
      "closet",
    ]);
  });

  test("terminates cleanly on cyclic parent links", () => {
    const nodes = [
      { id: "a", parent: "b" },
      { id: "b", parent: "a" },
    ];
    assert.deepEqual(collectParentSubtree(nodes, ["a"]), ["a", "b"]);
  });
});
