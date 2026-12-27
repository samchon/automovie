import assert from "node:assert/strict";
import { test } from "vitest";

import { listHungVertices } from "./listHungVertices";

test("a link carries what hangs on it, alone or with the rest of the body, and an empty slot counts for nothing", (): void => {
  const parentOf: ReadonlyMap<string, string> = new Map([["upper", "trunk"], ["lower", "upper"], ["hand", "lower"]]);
  const skin = {
    joints: ["trunk", "upper", "lower", "hand"], method: "dual-quaternion" as const, influences: 2,
    boneIndices: [0, 3, 0, 1, 1, 2, 2, 3], weights: [1, 0, 0.5, 0.5, 0.4, 0.6, 0.3, 0.7],
  };
  assert.deepEqual(listHungVertices(skin, parentOf, ["upper", "lower"]), [{ alone: [2, 3], shared: [1] }, { alone: [3], shared: [2] }]);
});
