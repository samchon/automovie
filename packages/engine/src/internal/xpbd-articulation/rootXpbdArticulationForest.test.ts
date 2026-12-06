import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import { rootXpbdArticulationForest } from "./rootXpbdArticulationForest";

describe("rootXpbdArticulationForest", () => {
  const node = (parent?: AutoMovieEngineXpbdArticulation.INode): AutoMovieEngineXpbdArticulation.INode =>
    ({ parent, children: [] }) as unknown as AutoMovieEngineXpbdArticulation.INode;

  test("climbs parents to the tree's root", () => {
    const root = node();
    const leaf = node(node(node(root)));
    assert.equal(rootXpbdArticulationForest(leaf), root);
  });

  test("returns a root itself", () => {
    const root = node();
    assert.equal(rootXpbdArticulationForest(root), root);
  });
});
