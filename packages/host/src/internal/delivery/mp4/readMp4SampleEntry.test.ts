import assert from "node:assert/strict";
import { test } from "vitest";

import { writeMp4Box } from "../../test/mp4/writeMp4Box";
import { writeMp4Words } from "../../test/mp4/writeMp4Words";
import type { IMp4SampleEntry } from "./IMp4SampleEntry";
import { readMp4SampleEntry } from "./readMp4SampleEntry";

const CHILD: Buffer = writeMp4Box("wave", Buffer.from([7]));

test("a sound entry of ISO and of each QuickTime version keeps its channels, rate and boxes", () => {
  // Two channels of 16 bits at 48 kHz, then the version's own fields.
  function fixed(version: number): Buffer {
    return Buffer.concat([
      Buffer.alloc(8),
      writeMp4Words(version << 16, 0, (2 << 16) | 16, 0),
      Buffer.from("bb800000", "hex"),
    ]);
  }
  // Version 2 states the rate as a double and the channels as a word instead.
  const second: Buffer = Buffer.alloc(64);
  fixed(2).copy(second);
  second.writeDoubleBE(192_000, 32);
  second.writeUInt32BE(6, 40);
  const cases: readonly [Buffer, IMp4SampleEntry["sound"]][] = [
    [fixed(0), { channels: 2, sampleRate: 48_000 }],
    [Buffer.concat([fixed(1), Buffer.alloc(16)]), { channels: 2, sampleRate: 48_000 }],
    [second, { channels: 6, sampleRate: 192_000 }],
  ];
  for (const [fields, sound] of cases)
    assert.deepEqual(read("soun", 0, writeMp4Box("sowt", fields, CHILD)), {
      type: "sowt",
      sound,
      boxes: [{ type: "wave", data: Buffer.from([7]) }],
    });
  // Under an `stsd` of version 1, an entry of version 1 has no such fields.
  assert.equal(
    read("soun", 1, writeMp4Box("mp4a", fixed(1), CHILD)).boxes[0]?.type,
    "wave",
  );
});

test("a QuickTime picture entry may close its boxes with a zero word", () => {
  const entry: Buffer = writeMp4Box("png ", Buffer.alloc(78), CHILD, writeMp4Words(0));
  assert.deepEqual(read("vide", 0, entry).boxes, [
    { type: "wave", data: Buffer.from([7]) },
  ]);
});

test("an entry of another handler is named without reading its fields", () => {
  assert.deepEqual(read("text", 0, writeMp4Box("tx3g", Buffer.alloc(3))), {
    type: "tx3g",
    boxes: [],
  });
});

test("a description without an entry is refused", () => {
  assert.throws((): IMp4SampleEntry => read("vide", 0), /no sample entry/u);
});

function read(
  handler: string,
  version: number,
  ...entries: Buffer[]
): IMp4SampleEntry {
  const bytes: Buffer = Buffer.concat([
    writeMp4Words(version << 24, entries.length),
    ...entries,
  ]);
  return readMp4SampleEntry(
    bytes,
    { type: "stsd", start: 0, end: bytes.length },
    handler,
  );
}
