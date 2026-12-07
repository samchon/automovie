import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import { pressed } from "./pressed";

const EXTERNAL: IAutoMovieMotionHumanColliders.IExternal = {
  subject: "chair",
  part: "seat",
  pose: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  shapes: [],
};

describe("pressed", () => {
  test("returns an external pressed by no body as it is", () => {
    assert.equal(pressed(EXTERNAL), EXTERNAL);
  });

  test("names the bones that press it on the other side and keeps the depth", () => {
    assert.deepStrictEqual(pressed({ ...EXTERNAL, pressed: { bones: ["leftUpperLeg", "hips"], depth: 0.02 } }).pressed, {
      bones: ["rightUpperLeg", "hips"],
      depth: 0.02,
    });
  });
});
