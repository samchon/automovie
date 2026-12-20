import { vclose } from "@automovie/config";
import { AutoMovieGeometryKinematicsOperations as K } from "@automovie/geometry";
import type { IAutoMovieMotionMateHip, IAutoMovieMotionMateSegment } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "./retainedRigs";
import { wearerSeat } from "./wearerSeat";

const zero = { x: 0, y: 0, z: 0 };
const rotation = { ...zero, w: 1 };

test("the mouth clears the outermost hip shape after rotating its local offset", () => {
  const rig: IRig = { parents: new Map([["hips", null]]), sites: new Map(),
    geometry: { joints: [], segments: [{ bone: "hips", shapes: [-0.2, 0.1].map((x) => ({
      id: String(x), kind: "sphere", radius: 0.05, material: "",
      transform: { position: { ...zero, x }, rotation },
    })) }] } };
  const hip: IAutoMovieMotionMateHip = { type: "hip", wearer: "actor", side: "left", height: 0.2, ahead: 0,
    room: 0.03, mouth: { ...zero, x: 0.1 }, rotation: { ...zero, y: 1, w: 0 } };
  assert.ok(vclose(wearerSeat(rig, hip)!.position, { x: 0.28, y: 0.2, z: 0 }));
  assert.ok(vclose(wearerSeat(rig, { ...hip, side: "right" })!.position, { x: -0.18, y: 0.2, z: 0 }));
  assert.equal(wearerSeat(rig, { ...hip, room: -1 }), null);
});

test("a forearm piece sits midway to the wrist in the elbow frame", () => {
  const rig: IRig = { parents: new Map(), sites: new Map(), skeleton: { id: "actor", bones: [] },
    resolve: () => K.indexResolvedBones([
      { bone: "leftLowerArm", worldPosition: { ...zero, x: 0.3 }, worldRotation: rotation, localRotation: rotation },
      { bone: "leftHand", worldPosition: { ...zero, x: 0.6 }, worldRotation: rotation, localRotation: rotation },
    ]) };
  const seat: IAutoMovieMotionMateSegment = { type: "segment", wearer: "actor", bone: "leftLowerArm" };
  assert.ok(vclose(wearerSeat(rig, seat)!.position, { ...zero, x: 0.15 }));
  assert.equal(wearerSeat(rig, { ...seat, bone: "rightLowerArm" }), null);
  assert.equal(wearerSeat(rig, { ...seat, parts: { cuff: "leftHand" } }), null);
});
