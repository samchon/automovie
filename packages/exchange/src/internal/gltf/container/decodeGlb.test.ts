import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { encodeGlbFixture } from "../../test/ingest/encodeGlbFixture";
import type { IParsedContainer } from "./IParsedContainer";
import { decodeGlb } from "./decodeGlb";

describe("decodeGlb", (): void => {
  const source: string = '{"version":2}';
  const json: Buffer = encodeGlbFixture(source);
  const binary: Uint8Array = Uint8Array.of(1, 3, 5, 7);
  const glb: Buffer = encodeGlbFixture(source, binary);

  test("reads the JSON and optional BIN chunks from the supplied byte view", (): void => {
    const shifted: Buffer = Buffer.concat([Buffer.from([255]), glb]).subarray(1);
    const findings: IAutoMovieGltfInspection.IFinding[] = [];
    const parsed: IParsedContainer = decodeGlb(shifted, findings);
    assert.equal(parsed.format, "glb");
    assert.deepEqual(parsed.json, { version: 2 });
    assert.ok(parsed.bin);
    assert.deepEqual(Array.from(parsed.bin), [1, 3, 5, 7]);
    // Zero-copy view invariant: BIN chunk is a direct subarray over the caller's backing ArrayBuffer.
    assert.equal(parsed.bin.buffer, shifted.buffer);
    assert.equal(parsed.bin.byteOffset, shifted.byteOffset + shifted.byteLength - binary.byteLength);
    assert.equal(parsed.bin.byteLength, binary.byteLength);
    assert.deepEqual(decodeGlb(json, findings), {
      format: "glb",
      json: { version: 2 },
      bin: null,
    });
    assert.deepEqual(findings, []);
  });

  const extension: Buffer = chunk(0x12345678, Buffer.from([9, 8, 7, 6]));

  test("skips an extension's chunk of unknown type after the BIN chunk or in its place", (): void => {
    const findings: IAutoMovieGltfInspection.IFinding[] = [];
    const parsed: IParsedContainer = decodeGlb(append(glb, extension), findings);
    assert.deepEqual([parsed.json, [...parsed.bin!]], [{ version: 2 }, [1, 3, 5, 7]]);
    assert.equal(decodeGlb(append(json, extension), findings).bin, null);
    assert.deepEqual(findings, []);
  });

  const invalidUtf8: Buffer = Buffer.from(json);
  invalidUtf8[21] = 0xff;
  const refusals: readonly [string, Uint8Array, RegExp][] = [
    ["its full header", Buffer.alloc(19), /shorter than its mandatory header/],
    ["GLB magic", writeWord(json, 0, 0x12345678), /invalid magic value/],
    ["container version 2", writeWord(json, 4, 1), /container version 2/],
    ["a nonempty JSON chunk", writeWord(json, 12, 0), /not one whole JSON chunk/],
    ["JSON before binary data", writeWord(json, 16, 0x004e4942), /not one whole JSON chunk/],
    ["the whole JSON", writeWord(json, 12, 4096), /not one whole JSON chunk/],
    ["UTF-8 JSON", invalidUtf8, /JSON is invalid/],
  ];
  for (const [name, bytes, reason] of refusals)
    test(`needs ${name}`, (): void => {
      assert.throws((): unknown => decodeGlb(bytes, []), reason);
    });

  /** Each case with the binary bytes that are read and the places that are named. */
  const mended: readonly [string, Uint8Array, number[] | null, string[]][] = [
    ["another declared length", writeWord(json, 8, 999), null, ["GLB header"]],
    ["unaligned JSON, whose padding is no chunk", writeWord(json, 12, 13), null, ["GLB chunk 0", "GLB chunk 1"]],
    ["a partial trailing header", append(json, Buffer.alloc(4)), null, ["GLB chunk 1"]],
    ["unaligned BIN data", encodeGlbFixture(source, new Uint8Array(6)), [0, 0, 0, 0, 0, 0], ["GLB chunk 1"]],
    ["truncated BIN data", writeWord(glb, json.length, 8), [1, 3, 5, 7], ["GLB chunk 1"]],
    ["a second JSON chunk", writeWord(glb, json.length + 4, 0x4e4f534a), null, ["GLB chunk 1"]],
    ["a second BIN chunk", append(glb, chunk(0x004e4942, Buffer.alloc(4))), [1, 3, 5, 7], ["GLB chunk 2"]],
    ["a BIN chunk after a skipped chunk", append(append(json, extension), glb.subarray(json.length)), [1, 3, 5, 7], ["GLB chunk 2"]],
    ["an unaligned skipped chunk", append(json, chunk(0x12345678, Buffer.alloc(6))), null, ["GLB chunk 1"]],
  ];
  for (const [name, bytes, bin, paths] of mended)
    test(`reads the rest of a file with ${name}`, (): void => {
      const findings: IAutoMovieGltfInspection.IFinding[] = [];
      const parsed: IParsedContainer = decodeGlb(bytes, findings);
      assert.deepEqual(parsed.json, { version: 2 });
      assert.deepEqual(parsed.bin === null ? null : [...parsed.bin], bin);
      assert.deepEqual(findings.map(({ path }): string => path), paths);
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

function chunk(type: number, payload: Buffer): Buffer {
  const header: Buffer = Buffer.alloc(8);
  header.writeUInt32LE(payload.length, 0);
  header.writeUInt32LE(type, 4);
  return Buffer.concat([header, payload]);
}
