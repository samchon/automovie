import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { encodePngChunk } from "./encodePngChunk";

void test("frames an IEND chunk with the CRC every PNG file ends in", () => {
  // The constant IEND trailer of PNG section 11.2.5: CRC-32 of "IEND" is AE426082.
  assert.deepEqual(
    [...encodePngChunk("IEND", new Uint8Array(0))],
    [0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82],
  );
});

void test("prefixes the data length and covers type and data by the CRC", () => {
  const chunk = encodePngChunk("tEXt", new TextEncoder().encode("123456789"));
  const view = new DataView(chunk.buffer);
  assert.equal(view.getUint32(0), 9);
  assert.equal(chunk.length, 12 + 9);
  // The CRC-32 check value of "tEXt123456789" computed bit by bit.
  let crc = 0xffffffff;
  // Type and data span bytes 4 to 16; the CRC follows at byte 17.
  for (const byte of chunk.subarray(4, 17)) {
    crc ^= byte;
    for (let k = 0; k < 8; ++k) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  assert.equal(view.getUint32(17), (crc ^ 0xffffffff) >>> 0);
});
