import { AutoMovieGeometryHumanoidRomOperations } from "../../operations/AutoMovieGeometryHumanoidRomOperations";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { restRelativeConstraint } from "./restRelativeConstraint";

const HUMANOID_REST_FRAMES = AutoMovieGeometryHumanoidRomOperations.HUMANOID_REST_FRAMES;

void test("projects abduction to each shoulder frame and keeps unframed constraints", () => {
  const clinical: IAutoMovieJointConstraint = {
    flexion: { min: -60, max: 180 },
    abduction: { min: -30, max: 180 },
    twist: null,
  };
  const left = HUMANOID_REST_FRAMES.leftUpperArm!;
  const right = HUMANOID_REST_FRAMES.rightUpperArm!;
  assert.deepEqual(left.abduction, { sign: 1, neutral: 90 });
  assert.deepEqual(right.abduction, { sign: -1, neutral: 90 });

  assert.deepEqual(
    restRelativeConstraint(clinical, { abduction: left.abduction! }).abduction,
    { min: -120, max: 90 },
  );
  const mirrored = restRelativeConstraint(clinical, { abduction: right.abduction! });
  assert.deepEqual(mirrored.abduction, { min: -90, max: 120 });
  assert.equal(mirrored.flexion, clinical.flexion);
  assert.equal(mirrored.twist, null);
  assert.equal(mirrored.swingDeg, undefined);
});

void test("shifts a wide interval while preserving the configured swing policy", () => {
  const clinical: IAutoMovieJointConstraint = {
    flexion: { min: -180, max: 180 },
    abduction: { min: -180, max: 180 },
    twist: null,
    swingDeg: 100,
  };
  const frame = { abduction: { sign: 1 as const, neutral: 30 } };
  const result = restRelativeConstraint(clinical, frame);
  assert.deepEqual(result.abduction, { min: -210, max: 150 });
  assert.equal(result.swingDeg, 100);
  assert.equal(restRelativeConstraint({ ...clinical, swingDeg: null }, frame).swingDeg, null);
});
