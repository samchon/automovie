import assert from "node:assert/strict";
import { describe, test } from "vitest";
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

  test("visits a node declared twice once", () => {
    const nodes = [
      { id: "nook", parent: "hall" },
      { id: "nook", parent: "hall" },
    ];
    assert.deepEqual(collectParentSubtree(nodes, ["hall"]), ["hall", "nook"]);
  });

  test("terminates cleanly on cyclic parent links", () => {
    const nodes = [
      { id: "a", parent: "b" },
      { id: "b", parent: "a" },
    ];
    assert.deepEqual(collectParentSubtree(nodes, ["a"]), ["a", "b"]);
  });
});
