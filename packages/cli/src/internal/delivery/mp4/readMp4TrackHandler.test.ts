import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IMp4Box } from "./IMp4Box";
import { readMp4TrackHandler } from "./readMp4TrackHandler";

describe("readMp4TrackHandler", () => {
  test("reads a track's own handler and refuses a short handler payload", () => {
    // Version, flags and pre_defined, then the handler type `soun`.
    const header: Buffer = Buffer.from("0000000000000000736f756e", "hex");
    const track: Buffer = boxed("mdia", boxed("hdlr", header));
    const short: Buffer = boxed("mdia", boxed("hdlr", header.subarray(0, 11)));
    assert.equal(readMp4TrackHandler(track, payload("trak", track)), "soun");
    assert.throws(
      () => readMp4TrackHandler(short, payload("trak", short)),
      /hdlr box is short/u,
    );
  });

  test("refuses a track without its media box", () => {
    const empty: Buffer = Buffer.alloc(0);
    assert.throws(
      () => readMp4TrackHandler(empty, payload("trak", empty)),
      /missing mdia/u,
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
