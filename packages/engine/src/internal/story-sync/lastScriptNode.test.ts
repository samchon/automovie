import type { IAutoMovieScriptNode } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { lastScriptNode } from "./lastScriptNode";

function node(id: string, name: string): IAutoMovieScriptNode {
  return { kind: "beat", id, name } as unknown as IAutoMovieScriptNode;
}

describe("lastScriptNode", (): void => {
  test("returns the last node of a repeated id", (): void => {
    const tree: IAutoMovieScriptNode[] = [node("a", "first"), node("b", "other"), node("a", "second")];
    assert.equal(lastScriptNode(tree, "a"), tree[2]);
  });

  test("returns undefined for an absent id or an empty tree", (): void => {
    assert.equal(lastScriptNode([node("a", "x")], "z"), undefined);
    assert.equal(lastScriptNode([], "a"), undefined);
  });
});
