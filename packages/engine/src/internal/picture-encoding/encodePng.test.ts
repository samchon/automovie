import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { encodePng } from "./encodePng";

const decode = (text: string): Uint8Array => Uint8Array.from(atob(text), (c: string): number => c.charCodeAt(0));

void test("writes the signature, the IHDR facts and a stored zlib stream", () => {
  const file = decode(encodePng({ width: 2, height: 1, channels: 3, pixels: new Uint8Array([1, 2, 3, 4, 5, 6]) }));
  const view = new DataView(file.buffer);
  assert.deepEqual([...file.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(String.fromCharCode(...file.subarray(12, 16)), "IHDR");
  assert.equal(view.getUint32(16), 2);
  assert.equal(view.getUint32(20), 1);
  assert.equal(file[24], 8);
  assert.equal(file[25], 2);
  // IDAT: zlib header 78 01, one final stored block of 7 bytes, filter 0 then the row.
  assert.equal(String.fromCharCode(...file.subarray(37, 41)), "IDAT");
  assert.deepEqual([...file.subarray(41, 41 + 2 + 5 + 7)], [0x78, 0x01, 1, 7, 0, 0xf8, 0xff, 0, 1, 2, 3, 4, 5, 6]);
  // Adler-32 of [0,1,2,3,4,5,6]: a = 22, b = 63.
  assert.equal(view.getUint32(41 + 14), (63 << 16) | 22);
  assert.deepEqual([...file.subarray(file.length - 8)], [0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
});

void test("maps one to four channels to grey, grey-alpha, RGB and RGBA", () => {
  for (const [channels, type] of [[1, 0], [2, 4], [3, 2], [4, 6]] as const)
    assert.equal(decode(encodePng({ width: 1, height: 1, channels, pixels: new Uint8Array(channels) }))[25], type);
});

void test("refuses a non-positive size, a channel count outside 1 to 4 and a short buffer", () => {
  assert.throws(() => encodePng({ width: 0, height: 1, channels: 1, pixels: new Uint8Array(0) }), /width/);
  assert.throws(() => encodePng({ width: 1, height: 0, channels: 1, pixels: new Uint8Array(0) }), /height/);
  assert.throws(() => encodePng({ width: 1, height: 1, channels: 5 as 4, pixels: new Uint8Array(5) }), /channels/);
  assert.throws(() => encodePng({ width: 2, height: 2, channels: 1, pixels: new Uint8Array(3) }), /4 bytes, got 3/);
});
