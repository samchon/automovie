import assert from "node:assert/strict";
import { test } from "node:test";

import type { IMp4Box } from "./IMp4Box";
import { readMp4AacDescription } from "./readMp4AacDescription";

const AAC_LC_STEREO: string =
  "00000000031600010004110000000000000000000000000005021210";

function description(bytes: Buffer): IMp4Box {
  return { type: "esds", start: 0, end: bytes.length };
}

test("AAC description decodes the LC object, indexed 44.1 kHz rate and stereo channels", () => {
  const bytes: Buffer = Buffer.from(AAC_LC_STEREO, "hex");
  assert.deepEqual(readMp4AacDescription(bytes, description(bytes)), {
    codec: "mp4a",
    audioObjectType: 2,
    sampleRate: 44_100,
    channelCount: 2,
  });
});

test("AAC description distinguishes a short descriptor from an unexpected descriptor tag", () => {
  const full: Buffer = Buffer.from(AAC_LC_STEREO, "hex");
  const short: Buffer = full.subarray(0, -1);
  assert.throws(
    () => readMp4AacDescription(short, description(short)),
    /esds box is short/u,
  );

  const wrongTag: Buffer = Buffer.from(full);
  wrongTag[9] = 6;
  assert.throws(
    () => readMp4AacDescription(wrongTag, description(wrongTag)),
    /lacks descriptor tag 4/u,
  );
});
