import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieImage } from "@automovie/interface";

import { validateModelImages } from "./validateModelImages";

// A PNG signature, a 13-byte IHDR (width, height, depth, colour type,
// compression, filter, interlace) and its 4-byte CRC: 33 bytes, 44 base64
// characters, exactly the header the validator decodes.
function png(width: number, height: number, depth: number = 8, colour: number = 6, interlace: number = 0): string {
  const be = (value: number): number[] => [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
  const bytes: number[] = [
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ...be(13), 0x49, 0x48, 0x44, 0x52,
    ...be(width), ...be(height),
    depth, colour, 0, 0, interlace,
    0, 0, 0, 0,
  ];
  return btoa(String.fromCharCode(...bytes));
}

const paths = (images: object[] | undefined): string[] => {
  const out = new AutoMovieGeometryViolationCollector();
  validateModelImages(images as IAutoMovieImage[] | undefined, "$i", out);
  return out.items.map((item) => item.path);
};

describe("validateModelImages", (): void => {
  test("absent images, or PNGs of every colour type, are admitted", (): void => {
    assert.deepEqual(paths(undefined), []);
    assert.deepEqual(
      paths([0, 2, 4, 6].map((colour, index) => ({ id: `t${index}`, data: png(3, 2, 8, colour) }))),
      [],
    );
  });

  test("refuses empty, prefixed or non-PNG data", (): void => {
    assert.deepEqual(paths([{ id: "a", data: "" }]), ["$i[0].data"]);
    assert.deepEqual(paths([{ id: "a", data: `data:image/png;base64,${png(1, 1)}` }]), ["$i[0].data"]);
    assert.deepEqual(paths([{ id: "a", data: btoa("x".repeat(33)) }]), ["$i[0].data"]);
  });

  test("admits 16-bit, palette and interlaced PNGs, and refuses what the format does not define", (): void => {
    for (const data of [png(3, 2, 16), png(3, 2, 2, 3), png(3, 2, 8, 6, 1)])
      assert.deepEqual(paths([{ id: "a", data }]), []);
    for (const data of [png(3, 2, 16, 3), png(3, 2, 4, 2), png(3, 2, 8, 5), png(3, 2, 8, 6, 2)])
      assert.deepEqual(paths([{ id: "a", data }]), ["$i[0].data"]);
  });

  test("each edge lies in the format's own range, [1, 2^31 - 1]", (): void => {
    assert.deepEqual(paths([{ id: "a", data: png(16384, 1) }]), []);
    assert.deepEqual(paths([{ id: "a", data: png(2 ** 31, 0) }]), ["$i[0].data", "$i[0].data"]);
  });

  test("a repeated image id is refused", (): void => {
    const result = paths([
      { id: "a", data: png(1, 1) },
      { id: "a", data: png(1, 1) },
    ]);
    assert.equal(result.length, 1);
    assert.match(result[0]!, /^\$i\[1\]\.id/);
  });
});
