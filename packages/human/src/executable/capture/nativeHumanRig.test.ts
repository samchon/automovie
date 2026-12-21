import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanSkinTubeFace } from "../../internal/test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../../internal/test/skin-rig/createHumanSkinTubeFrames";
import { nativeHumanRig } from "./nativeHumanRig";

test("native placement carries both wrists and fingertips through the bind in metres", () => {
  const frames = createHumanSkinTubeFrames();
  const { mouth } = createHumanSkinTubeFace();
  const points = new Map<string, AutoMovieVector3Tuple>([["axisCrown", [0, 1640, 0]]]);
  for (const [point, frame] of Object.entries({
    upperarm: "humerus", lowerarm: "forearm", hand: "hand", thigh: "femur",
    calf: "tibia", foot: "foot", footBall: "bigtoe.proximal",
  })) points.set(point, frames.get(frame)!.origin);
  for (const finger of ["index", "middle", "ring", "pinky", "thumb",
    "bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"]) {
    const parts = finger.endsWith("toe") ? ["proximal", "distal"] :
      finger === "thumb" ? ["metacarpal", "proximal", "distal"] : ["proximal", "middle", "distal"];
    for (const [i, part] of parts.entries())
      points.set(finger + (i + 1), frames.get(finger + "." + part)!.origin);
    const [x, y, z] = points.get(finger + parts.length)!;
    points.set(finger + "End", [x + 15, y - 4, z]);
  }
  function bind() {
    const result = nativeHumanRig({ frames, point: (name) => points.get(name)! }, mouth);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return new Map(result.value.bind.flatMap((line) => line.stations.flatMap((station) =>
      station.joints.map((joint) => [joint, station.position] as const))));
  }
  const a = bind();
  const delta = 12;
  for (const [name, [x, y, z]] of points)
    if (name === "hand" || (!name.includes("toe") && /^(index|middle|ring|pinky|thumb)/.test(name)))
      points.set(name, [x, y - delta, z]);
  const b = bind();
  assert.deepEqual(a.get("leftHand"), { x: 0.41, y: 0.96, z: 0.12 });
  assert.deepEqual(b.get("rightHand"), { x: -0.41, y: 0.948, z: 0.12 });
  assert.deepEqual(a.get("leftLowerArm"), b.get("leftLowerArm"));
  assert.deepEqual(a.get("rightFoot"), b.get("rightFoot"));
  assert.equal(b.get("rightLittleDistal")!.y, (860 - delta) / 1000);
});
