import type { IAutoMovieMotionFrameTarget as Target } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { carriedBy } from "./carriedBy";

const TRANSFORM = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

describe("carriedBy", () => {
  it("names whom a place moves with, through its offsets", () => {
    const own: Target = { type: "site", site: "sternum" };
    assert.equal(carriedBy({ type: "world", transform: TRANSFORM }, "a"), null);
    assert.equal(carriedBy(own, "a"), "a");
    assert.equal(carriedBy({ ...own, entity: "b" }, "a"), "b");
    assert.equal(carriedBy({ type: "offset", of: { ...own, entity: "b" }, transform: TRANSFORM }, "a"), "b");
    assert.equal(carriedBy({ type: "offset", of: { type: "world", transform: TRANSFORM }, transform: TRANSFORM }, "a"), null);
  });
});
