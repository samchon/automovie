import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IMp4Box } from "./IMp4Box";
import { readMp4TrackEdits } from "./readMp4TrackEdits";

describe("readMp4TrackEdits", () => {
  test("preserves signed edit media times and rate components in v0 and v1", () => {
    // v0: one entry, duration 1000, media time -1, rate 1 and -32768/65536.
    const narrow: Buffer = Buffer.from(
      "0000000000000001000003e8ffffffff00018000",
      "hex",
    );
    // v1: one entry, duration 2^32 + 3, media time -2, rate -1 and 16384.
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

  test("refuses an edit container without its list", () => {
    const track: Buffer = boxed("edts", Buffer.alloc(0));
    assert.throws(
      () => readMp4TrackEdits(track, payload("trak", track)),
      /missing elst/u,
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
