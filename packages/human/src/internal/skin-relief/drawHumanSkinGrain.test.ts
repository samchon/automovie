import { Buffer } from "node:buffer";
import assert from "node:assert/strict";
import { inflateSync } from "node:zlib";
import { test } from "vitest";

import { drawHumanSkinGrain } from "./drawHumanSkinGrain";

function decodePng(base64: string): { readonly width: number; readonly height: number; readonly pixels: Uint8Array } {
  const bytes: Buffer = Buffer.from(base64, "base64");
  assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  const width: number = bytes.readUInt32BE(16);
  const height: number = bytes.readUInt32BE(20);
  const chunks: Buffer[] = [];
  for (let at: number = 8; at < bytes.length; at += 12 + bytes.readUInt32BE(at))
    if (bytes.toString("latin1", at + 4, at + 8) === "IDAT")
      chunks.push(bytes.subarray(at + 8, at + 8 + bytes.readUInt32BE(at)));
  const raw: Buffer = inflateSync(Buffer.concat(chunks));
  const stride: number = 3 * width;
  const pixels: Uint8Array = new Uint8Array(stride * height);
  for (let y: number = 0; y < height; ++y)
    pixels.set(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), stride * y);
  return { width, height, pixels };
}

test("drawHumanSkinGrain produces a compact, deterministic, cached 64x64 tileable normal PNG", (): void => {
  const flat = drawHumanSkinGrain(42, 0);
  assert.equal(flat.size, 64);
  assert.equal(flat.pixels.length, 3 * 64 * 64);
  for (let i: number = 0; i < flat.pixels.length; i += 3) {
    assert.equal(flat.pixels[i], 128);
    assert.equal(flat.pixels[i + 1], 128);
    assert.equal(flat.pixels[i + 2], 255);
  }
  const decodedFlat = decodePng(flat.png);
  assert.equal(decodedFlat.width, 64);
  assert.equal(decodedFlat.height, 64);
  assert.deepEqual(decodedFlat.pixels, flat.pixels);

  const first = drawHumanSkinGrain(42, 0.6);
  const repeated = drawHumanSkinGrain(42, 0.6);
  // Cached tile returns exact same object identity on repeated (seed, pores).
  assert.equal(repeated, first);
  assert.notEqual(first.id, flat.id);

  // Different seed produces distinct micro-grain normals and id.
  const other = drawHumanSkinGrain(99, 0.6);
  assert.notEqual(other.id, first.id);
  assert.notDeepEqual(other.pixels, first.pixels);

  // Non-zero pores produce genuine tangent-space slopes with positive Z everywhere.
  let sloped: number = 0;
  for (let i: number = 0; i < first.pixels.length; i += 3) {
    const nx: number = (first.pixels[i]! - 128) / 127;
    const ny: number = (first.pixels[i + 1]! - 128) / 127;
    const nz: number = (first.pixels[i + 2]! - 128) / 127;
    assert.ok(nz > 0.5, `positive tangent Z expected, got ${nz}`);
    if (Math.abs(nx) > 0.02 || Math.abs(ny) > 0.02) ++sloped;
  }
  assert.ok(sloped > 1000, `expected textured grain slopes, got ${sloped}`);
});
