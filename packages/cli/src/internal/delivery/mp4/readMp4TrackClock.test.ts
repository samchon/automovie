import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IMp4Box } from "./IMp4Box";
import { readMp4TrackClock } from "./readMp4TrackClock";

describe("readMp4TrackClock", () => {
  test("reads the v0 timescale and duration and refuses a zero clock", () => {
    // Version 0: flags, creation, modification, timescale 1000, duration 48000.
    const movie: Buffer = Buffer.from(
      "000000000000000000000000000003e80000bb80",
      "hex",
    );
    const box: IMp4Box = payload("mvhd", movie);
    assert.deepEqual(readMp4TrackClock(movie, box), {
      timescale: 1000,
      duration: 48_000n,
    });
    assert.throws(
      () => readMp4TrackClock(Buffer.alloc(20), box),
      /zero mvhd timescale/u,
    );
  });

  test("preserves v1 durations beyond 32 bits and omits a timescale for track headers", () => {
    const media: Buffer = Buffer.alloc(32);
    media[0] = 1;
    media.writeUInt32BE(48_000, 20);
    media.writeBigUInt64BE(4_294_967_303n, 24);
    assert.deepEqual(readMp4TrackClock(media, payload("mdhd", media)), {
      timescale: 48_000,
      duration: 4_294_967_303n,
    });
    const track: Buffer = Buffer.alloc(36);
    track[0] = 1;
    track.writeUInt32BE(19, 20);
    track.writeBigUInt64BE(8_589_934_591n, 28);
    assert.deepEqual(readMp4TrackClock(track, payload("tkhd", track)), {
      timescale: 0,
      duration: 8_589_934_591n,
    });
  });

  test("reads a v0 track header duration after its id and reserved word", () => {
    const track: Buffer = Buffer.alloc(24);
    track.writeUInt32BE(7, 12);
    track.writeUInt32BE(241, 20);
    assert.deepEqual(readMp4TrackClock(track, payload("tkhd", track)), {
      timescale: 0,
      duration: 241n,
    });
    assert.throws(
      () => readMp4TrackClock(track.subarray(0, 23), payload("tkhd", track.subarray(0, 23))),
      /tkhd box is short/u,
    );
  });
});

function payload(type: string, bytes: Buffer): IMp4Box {
  return { type, start: 0, end: bytes.length };
}
