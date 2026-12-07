import { encodeGlbFixture } from "../../../../../../test/src/support/ingest/encodeGlbFixture";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import type { IParsedContainer } from "./IParsedContainer";
import { decodeGlb } from "./decodeGlb";

describe("decodeGlb", (): void => {
  const source: string = '{"version":2}';
  const json: Buffer = encodeGlbFixture(source);
  const binary: Uint8Array = Uint8Array.of(1, 3, 5, 7);
  const glb: Buffer = encodeGlbFixture(source, binary);

  test("reads the JSON and optional BIN chunks from the supplied byte view", (): void => {
    const shifted: Buffer = Buffer.concat([Buffer.from([255]), glb]).subarray(1);
    const parsed: IParsedContainer = decodeGlb(shifted, false);
    assert.equal(parsed.format, "glb");
    assert.deepEqual(parsed.json, { version: 2 });
    assert.ok(parsed.bin);
    assert.deepEqual(Array.from(parsed.bin), [1, 3, 5, 7]);
    // Zero-copy view invariant: BIN chunk is a direct subarray over the caller's backing ArrayBuffer.
    assert.equal(parsed.bin.buffer, shifted.buffer);
    assert.equal(parsed.bin.byteOffset, shifted.byteOffset + shifted.byteLength - binary.byteLength);
    assert.equal(parsed.bin.byteLength, binary.byteLength);
    assert.deepEqual(decodeGlb(json, true), {
      format: "vrm",
      json: { version: 2 },
      bin: null,
    });
  });

  const invalidUtf8: Buffer = Buffer.from(json);
  invalidUtf8[21] = 0xff;
  const cases: readonly [string, Uint8Array, RegExp][] = [
    [
      "requires its full header",
      Buffer.alloc(19),
      /shorter than its mandatory header/,
    ],
    ["requires GLB magic", writeWord(json, 0, 0x12345678), /invalid magic value/],
    ["requires container version 2", writeWord(json, 4, 1), /container version 2/],
    [
      "checks the declared byte length",
      writeWord(json, 8, 999),
      /declared length does not match/,
    ],
    [
      "requires a nonempty JSON chunk",
      writeWord(json, 12, 0),
      /not one aligned JSON chunk/,
    ],
    [
      "requires four-byte JSON alignment",
      writeWord(json, 12, 13),
      /not one aligned JSON chunk/,
    ],
    [
      "requires JSON before binary data",
      writeWord(json, 16, 0x004e4942),
      /not one aligned JSON chunk/,
    ],
    [
      "refuses a truncated JSON chunk",
      writeWord(json, 12, 4096),
      /not one aligned JSON chunk/,
    ],
    [
      "refuses a partial trailing header",
      append(json, Buffer.alloc(4)),
      /truncated chunk header/,
    ],
    [
      "refuses unaligned BIN data",
      encodeGlbFixture(source, new Uint8Array(6)),
      /unaligned or truncated chunk/,
    ],
    [
      "refuses truncated BIN data",
      writeWord(glb, json.length, 8),
      /unaligned or truncated chunk/,
    ],
    [
      "refuses unknown trailing chunk types",
      writeWord(glb, json.length + 4, 0x4e4f534a),
      /only one optional BIN chunk/,
    ],
    [
      "refuses a second BIN chunk",
      append(glb, glb.subarray(json.length)),
      /only one optional BIN chunk/,
    ],
    ["refuses invalid UTF-8 JSON", invalidUtf8, /JSON is invalid/],
  ];
  for (const [name, bytes, reason] of cases)
    test(name, (): void => {
      assert.throws(() => decodeGlb(bytes, false), reason);
    });
});

function writeWord(bytes: Buffer, offset: number, value: number): Buffer {
  const copy: Buffer = Buffer.from(bytes);
  copy.writeUInt32LE(value, offset);
  return copy;
}

function append(bytes: Buffer, tail: Buffer): Buffer {
  const copy: Buffer = Buffer.concat([bytes, tail]);
  copy.writeUInt32LE(copy.length, 8);
  return copy;
}
