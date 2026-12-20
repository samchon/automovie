import type {
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalSimulation,
} from "@automovie/interface";
import type { IAutoMoviePhysicsHistory } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { decodePhysicalArchive, encodePhysicalArchive, preparePhysicalPlayback } from "./physicalArchive";

test("a held physical root retains exact frames, ownership and independent byte and expansion limits", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const identity: string = "sha256:" + "a".repeat(64);
  const frames: IAutoMoviePhysicalFrame[] = [0, 1 / 30, 2 / 30, 0.1].map((time) => ({
    time, bodies: { ball: { root: {
      position: zero, rotation: { ...zero, w: 1 }, velocity: zero, angularVelocity: zero,
    } } },
  }));
  const prefix: IAutoMoviePhysicalSimulation.IPrefix = { rate: 30, end: 0.1, frames };
  const encoded = encodePhysicalArchive(prefix, identity, Number.MAX_SAFE_INTEGER);
  assert.ok(encoded.success);
  const { bytes } = encoded.value;
  const limits = { maximumFrames: 4, maximumSegments: 1, maximumBytes: bytes.length };
  assert.equal(encodePhysicalArchive(prefix, identity, bytes.length - 1).success, false);
  for (const limit of ["maximumBytes", "maximumFrames", "maximumSegments"] as const)
    assert.equal(decodePhysicalArchive(bytes, identity, { ...limits, [limit]: limits[limit] - 1 }).success, false);
  assert.equal(decodePhysicalArchive(bytes, "sha256:" + "b".repeat(64), limits).success, false);
  const decoded = decodePhysicalArchive(bytes, identity, limits);
  assert.ok(decoded.success);
  bytes[bytes.length - 1] = 0;
  assert.equal(decodePhysicalArchive(bytes, identity, limits).success, false);
  bytes.fill(0);
  const playback = decoded.value;
  assert.deepEqual(playback.at(0.1), frames[3]);
  playback.at(0).bodies.ball!.root!.position.x = 2;
  assert.deepEqual(playback.at(0), frames[0]);
  assert.equal(playback.ownershipAt("ball", "root", 0.025), "authored");
  assert.throws(() => playback.ownershipAt("ball", "leg", 0));
  assert.throws(() => playback.at(Number.NaN));
  assert.throws(() => playback.at(-Number.MIN_VALUE));
});

test("a solver archive retains substep impulses, frozen authority, and chord interpolation", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const identity = "sha256:" + "7".repeat(64);
  const point = { x: 1, y: 0, z: 2 };
  const normal = { x: 0, y: 1, z: 0 };
  const appliedImpulse = { a: 0, b: 0.25 };
  const history: IAutoMoviePhysicsHistory = {
    rate: 1, end: 1, impulses: [], ownership: [{ body: "ball", bone: "root", time: 0, kind: "dynamic" }],
    frames: [0, 1].map((time) => ({ time, bodies: { ball: { root: {
      position: { ...zero, y: 1 - time }, velocity: { ...zero, y: time - 1 },
      rotation: { ...zero, w: 1 }, angularVelocity: zero,
    } } } })),
    contacts: [{
      id: "impact", source: "solver", start: 0.75, end: 1, point, normal,
      a: { body: "floor", bone: "floor", shape: "floor", material: "floor" },
      b: { body: "ball", bone: "root", shape: "shell", material: "shell" },
      impulse: 0.25, separation: -0.01, compression: 0.01,
      samples: [{ start: 0.75, end: 1, point, normal, impulse: 0.25, separation: -0.01, compression: 0.01,
        appliedImpulse, compliant: { point, normal, separation: -0.01, appliedImpulse } }],
    }],
  };
  const written = encodePhysicalArchive(history, identity, Number.MAX_SAFE_INTEGER, history);
  assert.ok(written.success);
  const read = decodePhysicalArchive(written.value.bytes, identity,
    { maximumBytes: written.value.bytes.length, maximumSegments: 1, maximumFrames: 2 });
  assert.ok(read.success);
  const direct = preparePhysicalPlayback(history, identity);
  for (const second of [1, 0.25, 0, 0.25]) assert.deepEqual(direct.at(second), read.value.at(second));
  direct.at(1).bodies.ball!.root!.position.y = 42;
  assert.deepEqual(direct.at(1), history.frames[1]);
  assert.deepEqual(direct.contacts, read.value.contacts);
  assert.deepEqual(read.value.contacts, history.contacts);
  assert.ok(Object.isFrozen(read.value.contacts[0]!.samples![0]!.compliant!.appliedImpulse));
  assert.equal(read.value.ownershipAt("ball", "root", 0), "dynamic");
  assert.equal(read.value.at(0.25).bodies.ball!.root!.position.y, 0.75);
  assert.deepEqual(read.value.at(1), history.frames[1]);
});

test("archive admission rejects invalid input identity and nonunit or overflowing rotations", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const identity = "sha256:" + "1".repeat(64);
  function encode(x: number, w: number, key: string) {
    return encodePhysicalArchive({ rate: 1, end: 1, frames: [0, 1].map((time) => ({
      time, bodies: { a: { bone: { position: zero, rotation: { ...zero, x, w }, velocity: zero, angularVelocity: zero } } },
    })) }, key, 4096);
  }
  assert.equal(encode(0, 1, "invalid").success, false);
  assert.equal(encode(0, 0, identity).success, false);
  assert.equal(encode(0, 2, identity).success, false);
  assert.equal(encode(Number.MAX_VALUE, Number.MAX_VALUE, identity).success, false);
  assert.equal(encode(0, 1, identity).success, true);
});
