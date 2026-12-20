import type {
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalSimulation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { decodePhysicalArchive, encodePhysicalArchive } from "./physicalArchive";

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
