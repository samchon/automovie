import { AutoMovieGeometryConstruction } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../generation/anatomy/AutoMovieHumanBodyLaw";
import { AutoMovieHumanPreparedSkin as Skin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { M_AVERAGE } from "../test/people/M_AVERAGE";

test("a generated ring finger follows its own hand through archived and direct pose seeks", (): void => {
  const params = structuredClone(M_AVERAGE.params);
  params.extremities!.hands!.left.handLength = 185;
  const body = AutoMovieHumanBodyLaw.prepare(params);
  assert.ok(body.success);
  const arm = body.value.limbSources().arm("left");
  assert.ok(arm.success);
  const digit = arm.value.digit("finger.left.ring");
  assert.ok(digit);
  const { view, part } = digit.definition;
  assert.ok(view && part);
  const assembly = AutoMovieGeometryConstruction.realize(
    { name: "ring", root: view },
    { skin: true, chord: 0.00005, sources: new Map([[view.name, part]]) },
  );
  assert.deepEqual(assembly.diagnostics, []);
  const mesh = Skin.bodyMesh(assembly.mesh);
  const { frames, leftFrames } = Skin.bodyFrames(body.value);
  const options = { leftFrames, ...Skin.bodyFace(body.value) };
  const skin = Skin.prepare(mesh, frames, options);
  const key = Skin.identity(mesh, frames, options);
  const bytes = Skin.encode(skin, key, 64 * 1024 * 1024);
  const direct = skin.instantiate();
  const replay = Skin.decode(bytes, key, bytes.byteLength).instantiate();
  try {
    const neutral = direct.positions().slice();
    assert.equal(neutral.length, mesh.positions.length);
    assert.ok(neutral.length > 0);
    // Packed neutral attributes store metre coordinates as binary32.
    for (let i: number = 0; i < neutral.length; i++)
      assert.ok(Math.abs(neutral[i]! - mesh.positions[i]!) < 2e-7);
    // The farthest sample from the knuckle is on the distal cap. A single
    // proximal bend moves it rigidly with both downstream phalanges.
    const joint = (name: "leftRingProximal" | "leftRingDistal") =>
      direct.resolvedBones().find(({ bone }) => bone === name)!.worldPosition;
    const base = joint("leftRingProximal");
    function distance(xyz: Float64Array, i: number, origin: typeof base): number {
      return Math.hypot(xyz[i]! - origin.x, xyz[i + 1]! - origin.y, xyz[i + 2]! - origin.z);
    }
    let tip: number = 0;
    for (let i: number = 3; i < neutral.length; i += 3)
      if (distance(neutral, i, base) > distance(neutral, tip, base)) tip = i;
    const distal = joint("leftRingDistal");
    const length: number = distance(neutral, tip, distal);
    let bent: Float64Array | undefined;
    for (const bone of ["leftRingProximal", "rightRingProximal", "leftRingProximal"] as const) {
      for (const instance of [direct, replay])
        assert.ok(instance.applyPose({
          skeleton: skin.skeleton.id,
          root: null,
          joints: [{ bone, flexion: 45, abduction: 0, twist: 0 }],
        }).success);
      const positions = direct.positions();
      assert.deepEqual(replay.positions(), positions);
      if (bone === "rightRingProximal") assert.deepEqual(positions, neutral);
      else if (bent !== undefined) assert.deepEqual(positions, bent);
      else {
        const moved = joint("leftRingDistal");
        assert.ok(distance(neutral, tip, moved) > length);
        assert.ok(Math.abs(distance(positions, tip, moved) - length) < 1e-9);
        assert.ok(Math.abs(distance(positions, tip, base) - distance(neutral, tip, base)) < 1e-9);
        bent = positions.slice();
      }
    }
  } finally {
    direct.dispose();
    replay.dispose();
  }
});
