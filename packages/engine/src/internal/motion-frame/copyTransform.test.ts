import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { copyTransform } from "./copyTransform";

describe("copyTransform", () => {
  test("copies without sharing a record with the source", () => {
    const source: IAutoMovieRigidTransform = { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0.6, z: 0, w: 0.8 } };
    const copy: IAutoMovieRigidTransform = copyTransform(source);
    assert.deepEqual(copy, source);
    copy.position.x = 9;
    copy.rotation.w = 0;
    assert.equal(source.position.x, 1);
    assert.equal(source.rotation.w, 0.8);
  });
});
