import { nclose } from "@automovie/config";
import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieImportedNodeMotionProps } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { adoptClip } from "./adoptClip";

function source(): IAutoMovieImportedNodeMotionProps {
  return {
    sourceSkeleton: { id: "rig", bones: [
      { bone: "hips", parent: null, rest: AutoMovieGeometryTransform.identity(), constraint: null },
    ] },
    mapping: [{ node: "node", bone: "hips" }], motionId: "jump",
    clip: {
      id: "take", duration: 1, loop: "none", name: null, tracks: [
        { channel: { kind: "node", node: "node", path: "rotation" }, interpolation: "cubicspline",
          times: [0], values: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0] },
        { channel: { kind: "node", node: "node", path: "translation" }, interpolation: "cubicspline",
          times: [0, 1], values: [0, 0, 0, 0, 0, 0, 0, 4, 0, 0, -4, 0, 0, 0, 0, 0, 0, 0] },
      ],
    },
    sampleRate: 4,
  };
}

test("equal spline endpoints retain an interior hip excursion", () => {
  const request: IAutoMovieImportedNodeMotionProps = source();
  const result: ReturnType<typeof adoptClip> = adoptClip(request);
  assert.ok(result.success);
  const keys: typeof result.value.keyframes = result.value.keyframes;
  assert.deepEqual(keys.map((key) => key.time), [0, 0.25, 0.5, 0.75, 1]);
  assert.ok(nclose(keys[2]!.pose.root!.translation.y, 1, 0));
  request.clip.tracks[1]!.values.length = 0;
  assert.ok(!adoptClip(request).success);
  assert.ok(nclose(keys[2]!.pose.root!.translation.y, 1, 0));
});

test("node mappings are bijective and mixed channel interpolation is refused", () => {
  const request: IAutoMovieImportedNodeMotionProps = source();
  assert.ok(!adoptClip({ ...request, mapping: [...request.mapping, ...request.mapping] }).success);
  request.clip.tracks[0]!.interpolation = "linear";
  assert.ok(!adoptClip(request).success);
});

test("emits joints in canonical bone order regardless of mapping order", () => {
  const identity = AutoMovieGeometryTransform.identity();
  const base: IAutoMovieImportedNodeMotionProps = {
    sourceSkeleton: {
      id: "rig",
      bones: [
        { bone: "hips", parent: null, rest: identity, constraint: null },
        { bone: "spine", parent: "hips", rest: identity, constraint: null },
        { bone: "chest", parent: "spine", rest: identity, constraint: null },
      ],
    },
    mapping: [
      { node: "n_hips", bone: "hips" },
      { node: "n_spine", bone: "spine" },
      { node: "n_chest", bone: "chest" },
    ],
    motionId: "turn",
    clip: {
      id: "take",
      duration: 1,
      loop: "none",
      name: null,
      tracks: [
        { channel: { kind: "node", node: "n_hips", path: "rotation" }, interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, 0, 0, 0, 1] },
        { channel: { kind: "node", node: "n_spine", path: "rotation" }, interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, 0, Math.sin(0.1), 0, Math.cos(0.1)] },
        { channel: { kind: "node", node: "n_chest", path: "rotation" }, interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, Math.sin(0.05), 0, 0, Math.cos(0.05)] },
      ],
    },
    sampleRate: 4,
  };
  const forward = adoptClip(base);
  const reversed = adoptClip({ ...base, mapping: [...base.mapping].reverse() });
  assert.ok(forward.success && reversed.success);
  assert.deepEqual(forward.value, reversed.value);
  assert.deepEqual(
    forward.value.keyframes[0]!.pose.joints.map((joint) => joint.bone),
    ["chest", "hips", "spine"],
  );
});
