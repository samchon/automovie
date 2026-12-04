import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IMp4Box } from "./IMp4Box";
import { readMp4TrackClock } from "./readMp4TrackClock";
import { readMp4TrackEdits } from "./readMp4TrackEdits";
import { readMp4TrackHandler } from "./readMp4TrackHandler";

describe("MP4 track metadata", () => {
  test("reads the v0 timescale and duration and refuses a zero clock", () => {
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

  test("reads a track's own handler and refuses a short handler payload", () => {
    const header: Buffer = Buffer.from("0000000000000000736f756e", "hex");
    const track: Buffer = boxed("mdia", boxed("hdlr", header));
    const short: Buffer = boxed("mdia", boxed("hdlr", header.subarray(0, 11)));
    assert.equal(readMp4TrackHandler(track, payload("trak", track)), "soun");
    assert.throws(
      () => readMp4TrackHandler(short, payload("trak", short)),
      /hdlr box is short/u,
    );
  });

  test("preserves signed edit media times and rate components in v0 and v1", () => {
    const narrow: Buffer = Buffer.from(
      "0000000000000001000003e8ffffffff00018000",
      "hex",
    );
    const wide: Buffer = Buffer.from(
      "01000000000000010000000100000003fffffffffffffffeffff4000",
      "hex",
    );
    const narrowTrack: Buffer = boxed("edts", boxed("elst", narrow));
    const wideTrack: Buffer = boxed("edts", boxed("elst", wide));
    assert.deepEqual(readMp4TrackEdits(narrowTrack, payload("trak", narrowTrack)), [
      {
        segmentDuration: 1000n,
        mediaTime: -1n,
        mediaRateInteger: 1,
        mediaRateFraction: -32_768,
      },
    ]);
    assert.deepEqual(readMp4TrackEdits(wideTrack, payload("trak", wideTrack)), [
      {
        segmentDuration: 4_294_967_299n,
        mediaTime: -2n,
        mediaRateInteger: -1,
        mediaRateFraction: 16_384,
      },
    ]);
  });

  test("accepts a track without edits and refuses a truncated declared entry", () => {
    const empty: Buffer = Buffer.alloc(0);
    const countOnly: Buffer = Buffer.from("0000000000000001", "hex");
    const track: Buffer = boxed("edts", boxed("elst", countOnly));
    assert.deepEqual(readMp4TrackEdits(empty, payload("trak", empty)), []);
    assert.throws(
      () => readMp4TrackEdits(track, payload("trak", track)),
      /elst box is short/u,
    );
  });
});

function payload(type: string, bytes: Buffer): IMp4Box {
  return { type, start: 0, end: bytes.length };
}

function boxed(type: string, bytes: Buffer): Buffer {
  const header: Buffer = Buffer.alloc(8);
  header.writeUInt32BE(header.length + bytes.length, 0);
  header.write(type, 4, "ascii");
  return Buffer.concat([header, bytes]);
}
