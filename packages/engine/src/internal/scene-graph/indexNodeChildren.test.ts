import type { IAutoMovieNode } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineResolve } from "../../index";
import { indexNodeChildren } from "./indexNodeChildren";

test("keeps sibling insertion order and owns each result, even before a parent is seen", () => {
  const nodes = [
    node("leafB", "root"),
    node("root", null),
    node("nested", "leafB"),
    node("leafA", "root"),
    node("otherRoot", null),
  ];
  const indexed = indexNodeChildren(nodes);
  const expected = [["root", ["leafB", "leafA"]], ["leafB", ["nested"]]];
  assert.deepEqual([...indexed], expected);
  indexed.get("root")!.shift();
  assert.deepEqual([...AutoMovieEngineResolve.childrenIndex(nodes)], expected);
  assert.deepEqual([...indexNodeChildren([node("root", null)])], []);
});

function node(id: string, parent: string | null): IAutoMovieNode {
  return {
    id,
    name: null,
    parent,
    kind: "group",
    transform: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    mesh: null,
    camera: null,
    light: null,
    skin: null,
  };
}
