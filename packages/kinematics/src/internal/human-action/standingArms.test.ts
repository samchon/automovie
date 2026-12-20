import { AutoMovieGeometryFilmToleranceOperations as Film, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standingArms } from "./standingArms";

test("resting arms clear the thigh sweep without needing a mass product", () => {
  const rotation = Q.identity();
  const position = { x: 0, y: 0, z: 0 };
  let reads = 0;
  const result = standingArms("body", (pose) => {
    ++reads;
    const angle = pose.joints.find((joint) => joint.bone === "leftUpperArm")!.abduction!;
    return (["leftHand", "leftUpperLeg"] as const).map((bone) => ({
      bone, localRotation: rotation, worldRotation: rotation,
      worldPosition: bone === "leftHand" ? { ...position, x: Math.sin(angle * Q.DEG2RAD) } : position,
    }));
  }, { joints: [], segments: ["leftHand", "leftUpperLeg"].map((bone) => ({
    bone, shapes: [{ id: bone, kind: "sphere", radius: 0.125, material: "", transform: { position, rotation } }],
  })) });
  assert.ok(result);
  const angle = result.pose.joints.find((joint) => joint.bone === "leftUpperArm")!.abduction!;
  const limit = Math.asin(0.25) / Q.DEG2RAD;
  assert.ok(angle >= limit && angle - limit <= Film.FILM_REFINEMENT_ANGLE);
  assert.equal(result.pose.joints.find((joint) => joint.bone === "rightLowerArm")!.flexion, 12);
  assert.ok(reads <= 1 + Math.ceil(Math.log2(90 / Film.FILM_REFINEMENT_ANGLE)));
});
