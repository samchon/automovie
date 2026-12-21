import { AutoMovieGeometryKinematicsOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFlexedKneeFrame } from "../kinematics/segment-frame/humanFlexedKneeFrame";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import { deriveHumanJawRig } from "./deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "./deriveHumanSkinSkeleton";

test("a flexed calibration preserves the hinge plane on both sides despite tibial torsion", () => {
  const frames = createHumanSkinTubeFrames();
  const tibia = frames.get("tibia")!;
  frames.set("femur", { ...tibia, origin: [-40, 900, 80] });
  frames.set("foot", { ...tibia, origin: [0, 70, 110] });
  const knee = humanFlexedKneeFrame(
    frames.get("femur")!.origin, tibia.origin, frames.get("foot")!.origin,
  );
  frames.set("knee", knee);
  const jaw = deriveHumanJawRig(frames.get("eye")!.origin, createHumanSkinTubeFace().mouth);
  const rig = deriveHumanSkinSkeleton(frames, jaw);
  const resolve = AutoMovieGeometryKinematicsOperations.prepareResolvePose(
    rig.skeleton, rig.jointAxes, rig.restFrames,
  );
  for (const flexion of [0, 35, 90, 120]) {
    const angle = flexion * Math.PI / 180;
    for (const side of ["left", "right"] as const) {
      const bones = resolve({ skeleton: rig.skeleton.id, root: null, joints: [
        { bone: `${side}LowerLeg`, flexion, abduction: null, twist: null },
      ] });
      const ankle = bones.find(({ bone }) => bone === `${side}Foot`)!.worldPosition;
      const sign = side === "left" ? -1 : 1;
      // The calibration's sagittal direction has a 4:3 horizontal projection.
      assert.ok(Math.hypot(
        ankle.x + 0.32 * Math.sin(angle),
        ankle.y - 0.47 + 0.4 * Math.cos(angle),
        ankle.z - sign * (0.11 - 0.24 * Math.sin(angle)),
      ) < 1e-12, JSON.stringify({ flexion, side, ankle }));
    }
  }
});

test("a straight calibration cannot identify the hinge plane", () => {
  assert.throws(() => humanFlexedKneeFrame([0, 2, 0], [0, 1, 0], [0, 0, 0]), /direction/u);
});
