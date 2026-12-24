import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISkinSurface } from "./ISkinSurface";
import type { ISkinSurfaceCoder } from "./ISkinSurfaceCoder";
import { prepareSkinSurfaceCoder } from "./prepareSkinSurfaceCoder";

describe("prepareSkinSurfaceCoder", (): void => {
  const count: number = 400;
  /** Any numbers, the same in every run. */
  const any = (i: number): number => (Math.imul(i + 1, 0x9e3779b1) >>> 0) / 2 ** 32;
  const reach: Int32Array = Int32Array.from({ length: count }, (_: unknown, i: number): number => 2 * i + 1);
  const shading: number[] = Array.from({ length: 6 * count }, (_: unknown, i: number): number => any(i) * 2 - 1);
  const coder: ISkinSurfaceCoder = prepareSkinSurfaceCoder({ reach, shading });
  const ends: readonly number[] = [-32_768, -32_767, -1, 0, 1, 32_767];
  const surface: ISkinSurface = {
    // Every pair of ends follows another, then any number does.
    corrected: Int16Array.from({ length: 3 * count }, (_: unknown, i: number): number =>
      i < 120 ? ends[Math.floor(i / 3) % 6]! * (i % 2) + ends[i % 6]! * (1 - (i % 2)) : any(i) * 65_535 - 32_768,
    ),
    unit: 1 / 3,
    shading: Int16Array.from({ length: 3 * count }, (_: unknown, i: number): number =>
      i < 120 ? ends[(i * 7) % 6]! : any(-i) * 65_535 - 32_768,
    ),
    offsets: Float64Array.of(1, 2, 3),
    vertices: Int32Array.of(7),
    shifts: Float64Array.of(0.1, -0, 1e-300),
    shaded: Int32Array.of(5),
    turns: Float32Array.of(0.5, 0.25, -1),
  };

  test("keeps every number but what shading reads", (): void => {
    const none: Int16Array = new Int16Array(0);
    const missed: ISkinSurface["missed"] = { load: 0.3, stretched: true, leaned: false, flat: 70_000 };
    for (const one of [surface, { ...surface, shading: none }, { ...surface, corrected: none }, { ...surface, missed }, { ...surface, missed: { ...missed, stretched: false, leaned: true } }])
      assert.deepEqual(coder.decode(coder.encode(one)), { ...one, offsets: null });
  });

  test("reads a view of a larger buffer", (): void => {
    const bytes: Uint8Array = coder.encode(surface);
    const larger: Uint8Array = new Uint8Array(bytes.length + 10);
    larger.set(bytes, 3);
    assert.deepEqual(coder.decode(larger.subarray(3, 3 + bytes.length)), { ...surface, offsets: null });
  });

  test("writes a normal beside its rest in zeros", (): void => {
    const unit: number[] = shading.map((_: number, i: number): number => (i % 3 === 1 ? -1 : 0));
    const still: ISkinSurface = {
      ...surface,
      corrected: new Int16Array(3 * count).fill(9),
      shading: Int16Array.from({ length: 3 * count }, (_: unknown, i: number): number => (i % 3 === 1 ? -32_767 : 0)),
    };
    const bytes: Uint8Array = prepareSkinSurfaceCoder({ reach, shading: unit }).encode(still);
    assert.equal(bytes.subarray(-12 * count).filter((byte: number): boolean => byte !== 0).length, 3);
  });

  test("refuses bytes of another length or of another skin", (): void => {
    const bytes: Uint8Array = coder.encode(surface);
    assert.throws((): unknown => coder.decode(bytes.subarray(0, 60)), /length/u);
    assert.throws(
      (): unknown => prepareSkinSurfaceCoder({ reach: reach.subarray(1), shading }).decode(bytes),
      /length/u,
    );
  });
});
