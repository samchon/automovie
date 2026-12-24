import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { jointTraits } from "./jointTraits";

test("a joint goes along its axis, or its kind's own where it states none of any length", (): void => {
  const none: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  assert.deepEqual(jointTraits({ kind: "slider", axis: { x: 0, y: 0, z: -4 } }), { turns: false, way: { x: 0, y: 0, z: -1 } });
  for (const axis of [undefined, none]) {
    assert.deepEqual(jointTraits({ kind: "hinge", axis }), { turns: true, way: { x: 0, y: 1, z: 0 } });
    assert.deepEqual(jointTraits({ kind: "slider", axis }), { turns: false, way: { x: 1, y: 0, z: 0 } });
  }
});
