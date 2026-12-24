import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieSkinJoint,
  IAutoMovieExpressionJoint,
} from "@automovie/interface";

import { HELPER_TEST_SKELETON } from "../test/helper-joints/HELPER_TEST_SKELETON";

import { validateExpressionJoints } from "./validateExpressionJoints";

function binding(
  channel: string,
  joint: string,
  change: Partial<IAutoMovieExpressionJoint> = {},
): IAutoMovieExpressionJoint {
  return {
    channel,
    joint: joint as AutoMovieSkinJoint,
    flexion: 10,
    abduction: 0,
    twist: 0,
    ...change,
  };
}

function paths(bindings: IAutoMovieExpressionJoint[]): string[] {
  const out = new AutoMovieGeometryViolationCollector();
  validateExpressionJoints(bindings, HELPER_TEST_SKELETON, "$joints", out);
  return out.items.map((item) => item.path);
}

describe("validateExpressionJoints", (): void => {
  test("admits channels on bones and helpers, and a slide on a helper", (): void => {
    assert.deepEqual(
      paths([
        binding("jawOpen", "jaw"),
        binding("eyeBlinkLeft", "leftUpperLid"),
        binding("eyeSquintLeft", "leftUpperLid"),
        binding("tongueOut", "tongueRoot", { translation: { x: 0, y: 0, z: 0.004 } }),
        binding("tongueTipUp", "tongueRoot"),
        binding("eyeLookDownLeft", "leftEye"),
      ]),
      [],
    );
  });

  test("takes any name of a channel and refuses an undeclared joint and a repeated pair", (): void => {
    assert.deepEqual(paths([binding("shutter", "leftUpperLid")]), []);
    assert.deepEqual(paths([binding("jawOpen", "chin")]), ["$joints[0].joint"]);
    assert.deepEqual(paths([binding("jawOpen", "jaw"), binding("jawOpen", "jaw")]), ["$joints[1]"]);
  });

  test("refuses any slide of a humanoid bone", (): void => {
    assert.deepEqual(paths([binding("jawOpen", "jaw", { translation: { x: 0, y: 0, z: 0.004 } })]), ["$joints[0].translation"]);
  });
});
