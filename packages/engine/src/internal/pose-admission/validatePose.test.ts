import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSkeleton } from "@automovie/interface";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validatePose } from "./validatePose";

const SKELETON: IAutoMovieSkeleton = {
  id: "pose-rig",
  bones: [
    {
      bone: "leftLowerLeg",
      parent: null,
      rest: {
        translation: { x: 0, y: 0.5, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: {
        flexion: { min: 0, max: 135 },
        abduction: null,
        twist: null,
      },
    },
  ],
};

describe("validatePose", (): void => {
  test("validates into a fresh collector or an injected collector and catches out-of-range joints", (): void => {
    const clean = validatePose({
      skeleton: SKELETON,
      pose: {
        skeleton: "pose-rig",
        root: null,
        joints: [{ bone: "leftLowerLeg", flexion: 60, abduction: 0, twist: 0 }],
      },
    });
    assert.equal(clean.items.length, 0);

    const injected = new AutoMovieEngineViolationCollector();
    const returned = validatePose({
      skeleton: SKELETON,
      pose: {
        skeleton: "pose-rig",
        root: null,
        joints: [{ bone: "leftLowerLeg", flexion: 160, abduction: 15, twist: 0 }],
      },
      collector: injected,
    });
    assert.equal(returned, injected);
    assert.ok(injected.items.length >= 2);
  });
});
