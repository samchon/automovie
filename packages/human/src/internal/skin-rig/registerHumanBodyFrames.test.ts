import { AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../generation/anatomy/AutoMovieHumanBodyLaw";
import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { M_AVERAGE } from "../test/people/M_AVERAGE";
import { deriveHumanSkinSkeleton } from "./deriveHumanSkinSkeleton";

test("the skin bind resolves the body law's actual asymmetric joints and palm directions", () => {
  const params = structuredClone(M_AVERAGE.params);
  params.extremities!.hands!.left.handLength = 185;
  params.extremities!.feet!.right.ankleHeight = 73;
  const body = AutoMovieHumanBodyLaw.prepare(params);
  assert.ok(body.success);
  const { frames, leftFrames } = AutoMovieHumanPreparedSkin.bodyFrames(body.value);
  const source = body.value.anatomy;
  const positions = new Map(source.bones.map((b) => [b.bone, b.position]));
  // The jaw is independently fitted from oral anatomy. Isolate the bind
  // without requesting the mouth cut or any surface construction.
  const rig = deriveHumanSkinSkeleton(frames, {
    pivot: [0, 1.6, 0], incisor: [0.08, 1.6, 0], facialJaw: [0, 1.6, 0],
    headTurn: 0, reach: 0.08, flexionLimit: 35, channels: [],
  }, undefined, leftFrames);
  const resolve = AutoMovieCoreKinematics.prepareResolvePose(
    rig.skeleton, rig.jointAxes, rig.restFrames,
  );
  const bones = resolve({ skeleton: rig.skeleton.id, root: null, joints: [] });
  const derived = new Set(["head", "jaw", "upperChest", "leftToes", "rightToes"]);
  assert.equal(bones.length, 55);
  for (const bone of bones) {
    if (derived.has(bone.bone)) continue;
    const [x, y, z] = positions.get(bone.bone)!;
    const p = bone.worldPosition;
    assert.ok(Math.hypot(x - 1000 * p.x, y - 1000 * p.y, z + 1000 * p.z) < 1e-9, bone.bone);
  }
  for (const [side, map] of [["right", frames], ["left", leftFrames]] as const) {
    for (const [key, frame] of map) {
      const [x, y, z] = frame.axes;
      assert.ok(Math.abs(V.dot(x, V.cross(y, z)) - 1) < 1e-12, key);
    }
    const [x, y, z] = source.hands[side].frame.palmar;
    assert.ok(V.dot(map.get("hand")!.axes[0], [x, y, -z]) > 1 - 1e-12);
    const [a, b, c] = map.get("index.middle")!.origin;
    assert.deepEqual([a, b, -c], source.hands[side].fingers.Index.centres[1]);
  }
  assert.notEqual(leftFrames.get("index.middle")!.origin[0], frames.get("index.middle")!.origin[0]);
  assert.notEqual(leftFrames.get("foot")!.origin[1], frames.get("foot")!.origin[1]);

  // In clinical neutral the forearm extends the humerus. Flexion by a
  // quarter turn must move the wrist forward, keeping both segment lengths.
  for (const flexion of [90, 0, 90]) {
    const pose = resolve({
      skeleton: rig.skeleton.id,
      root: null,
      joints: [
        { bone: "leftLowerArm", flexion, abduction: 0, twist: 0 },
        { bone: "rightLowerArm", flexion, abduction: 0, twist: 0 },
      ],
    });
    for (const side of ["left", "right"]) {
      const at = (suffix: string): AutoMovieVector3Tuple => {
        const p = pose.find((item) => item.bone === side + suffix)!.worldPosition;
        return [p.x, p.y, p.z];
      };
      const upper = V.sub(at("LowerArm"), at("UpperArm"));
      const lower = V.sub(at("Hand"), at("LowerArm"));
      const length = V.norm(V.sub(positions.get(side + "Hand")!, positions.get(side + "LowerArm")!));
      assert.ok(Math.abs(1000 * V.norm(lower) - length) < 1e-9);
      if (flexion === 0) {
        assert.ok(V.dot(upper, lower) > 0);
        assert.ok(V.norm(V.cross(upper, lower)) < 1e-12);
      } else {
        assert.ok(Math.abs(V.dot(upper, lower)) < 1e-12);
        assert.ok(lower[0] > 0);
      }
    }
  }
});

test("registration preserves outward faces, chart coordinates and source storage", () => {
  const mesh: IAutoMovieConstructionRealization.IMesh = {
    positions: [0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 2],
    indices: [0, 2, 1, 0, 1, 3, 1, 2, 3, 0, 3, 2],
    coordinates: [0, 20, 0, 0, 20, 1, 1, 35, 0, 1, 36, 1],
    owners: ["arm.left", "hand.left"],
  };
  const original = structuredClone(mesh);
  const registered = AutoMovieHumanPreparedSkin.bodyMesh(mesh);
  assert.deepEqual(mesh, original);
  assert.deepEqual(registered.coordinates, original.coordinates);
  assert.deepEqual(registered.owners, original.owners);
  const point = (index: number): AutoMovieVector3Tuple => {
    const offset = 3 * registered.indices[index]!;
    return [registered.positions[offset]!, registered.positions[offset + 1]!, registered.positions[offset + 2]!];
  };
  const centre: AutoMovieVector3Tuple = [0.25, 0.25, -1.25];
  for (let i = 0; i < registered.indices.length; i += 3) {
    const a = point(i);
    const normal = V.cross(V.sub(point(i + 1), a), V.sub(point(i + 2), a));
    assert.ok(V.dot(normal, V.sub(a, centre)) > 0);
  }
  assert.deepEqual(AutoMovieHumanPreparedSkin.bodyMesh(registered), original);
});
