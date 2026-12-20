import { AutoMovieGeometryBoneIndex as Index, AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryTransform as T } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import { articulatedTracks } from "./articulatedTracks";
import { bindRecording } from "./bindRecording";

test("child offsets turn with their parent between recorded keys and retain the spawn once", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const identity = { ...origin, w: 1 };
  const rig: IRig = { parents: new Map([["hips", null], ["spine", "hips"]] as const), sites: new Map() };
  const samples: Reader.ISubject[] = [0, 1].map((time) => {
    const rotation = time ? { ...origin, z: 1, w: 0 } : identity;
    const root = { position: { ...origin, x: 2 + time * 2 }, rotation: identity };
    return {
      id: "walker", placement: null, root, motion: null, clinical: null, polygon: null, velocity: null,
      angularVelocity: null, bindings: [], surfaces: [], layers: [], coverage: null, limbs: [], travel: [],
      frames: [{ performer: "walker", type: "joint", path: ["spine"], world: T.of(root.position, identity) }],
      bones: K.indexResolvedBones([
        { bone: "hips", localRotation: rotation, worldPosition: origin, worldRotation: rotation },
        { bone: "spine", localRotation: identity, worldPosition: { ...origin, x: time ? -1 : 1 },
          worldRotation: rotation },
      ]),
    };
  });
  const tracks = articulatedTracks(samples, [0, 1], rig);
  assert.ok(tracks);
  assert.deepEqual(tracks.map((r) => r.joint), ["root", "hips", "spine"]);
  const playback: ReturnType<typeof bindRecording> = bindRecording({
    tracks, effects: [0, 1].map((filmSecond) => ({ filmSecond, samples: [] })),
  }, new Map([["walker", rig]]));
  function read(subject: Reader.ISubject, second: number): Reader.ISubject {
    return playback({ performers: [subject], filmSecond: second, shapes: [], effects: [], groupContacts: [],
      inHand: [], flights: [] }, second).performers[0]!;
  }
  const half = read(samples[0]!, 0.5);
  assert.ok(Math.abs(half.bones![Index.spine]!.worldPosition.y - 1) < 1e-12);
  assert.ok(Math.abs(half.frames[0]!.world.translation.x - 3) < 1e-12);
  assert.ok(Math.abs(half.frames[0]!.world.translation.y - 1) < 1e-12);
  half.bones![Index.spine]!.worldPosition.y = 37;
  assert.equal(read(samples[1]!, 1).root.position.x, 4);
  assert.ok(Math.abs(read(samples[0]!, 0.5).bones![Index.spine]!.worldPosition.y - 1) < 1e-12);
  assert.equal(articulatedTracks([samples[0]!, { ...samples[1]!, bones: null }], [0, 1], rig), null);
});
