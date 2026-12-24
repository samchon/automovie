import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { decodeOctahedralNormals } from "./decodeOctahedralNormals";
import { encodeOctahedralNormalsInto } from "./encodeOctahedralNormalsInto";

type IPair = readonly [number, number];
type IVector = readonly [number, number, number];

/** Encode at an even and at an odd offset, which take different ways through the encoder. */
function encode(normals: ArrayLike<number>): Int16Array {
  const count: number = normals.length / 3;
  const [even, odd]: Int16Array[] = [4, 5].map((offset: number): Int16Array => {
    const view: DataView = new DataView(new ArrayBuffer(4 * count + 8));
    assert.equal(encodeOctahedralNormalsInto(normals, view, offset), offset + 4 * count);
    return Int16Array.from({ length: 2 * count }, (_, i: number): number => view.getInt16(offset + 2 * i, true));
  });
  assert.deepEqual(odd, even);
  return even!;
}

const decode = (pairs: readonly IPair[]): Float32Array => decodeOctahedralNormals(Int16Array.from(pairs.flat()));

describe("octahedral I16 normals", (): void => {
  test("round-trips unit vectors across all octants and poles within 2e-4 rad", (): void => {
    const samples: readonly IVector[] = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
      [1, 1, 1],
      [-1, 1, 1],
      [1, -1, 1],
      [-1, -1, 1],
      [1, 1, -1],
      [-1, 1, -1],
      [1, -1, -1],
      [-1, -1, -1],
      [0.37, -0.81, -0.45],
      [-0.6, 0.4, -Math.sqrt(0.48)],
      [0.25, -0.75, -Math.sqrt(0.375)],
      [-0.9999, 0, -0.014],
      [0, -0.9999, -0.014],
      [-1e-6, -0.5, -0.8660254],
      [-0.5, -1e-6, -0.8660254],
      [-1e-7, -1e-7, -1],
      [1e-7, -1e-7, -1],
      [-1e-7, 1e-7, -1],
    ];
    const units: number[] = samples.flatMap((sample: IVector): number[] => {
      const length: number = Math.hypot(...sample);
      return sample.map((value: number): number => value / length);
    });
    const pairs: Int16Array = encode(units);
    assert.ok(pairs.every((value: number): boolean => value >= -32767));
    const decoded: Float32Array = decodeOctahedralNormals(pairs);
    assert.equal(decoded.length, units.length);
    samples.forEach((sample: IVector, i: number): void => {
      const dot: number = [0, 1, 2].reduce((sum: number, k: number): number => sum + units[3 * i + k]! * decoded[3 * i + k]!, 0);
      const angle: number = Math.acos(Math.max(-1, Math.min(1, dot)));
      assert.ok(angle < 2e-4, `angular error ${angle} for [${sample.join(", ")}]`);
    });
    // Re-encoding a decoded normal must return the exact same integer pair.
    assert.deepEqual(encode(decoded), pairs);
  });

  test("places the axes at the middle, the edges and the corner of the square", (): void => {
    assert.deepEqual([...encode([0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1])], [
      0, 0, 32767, 0, -32767, 0, 0, 32767, 0, -32767, 0, 0, 32767, 32767,
    ]);
  });

  test("canonicalizes folded lower-hemisphere seam coordinates and south-pole corners to an exact bijection", (): void => {
    const canonicalPairs: readonly IPair[] = [
      [-32767, 1],
      [32767, 1],
      [-32767, 12345],
      [32767, 25000],
      [1, -32767],
      [1, 32767],
      [2, 32767],
      [20000, -32767],
      [-32767, 0],
      [0, -32767],
      [32767, 32767],
      [-16384, -16384],
      [16384, -16384],
    ];
    assert.deepEqual([...encode(decode(canonicalPairs))], canonicalPairs.flat());
    // Every folded negative border duplicate and south-pole corner decodes to
    // the exact same unit vector as its canonical positive image. The least
    // integer has no positive partner and counts as the border.
    const foldedEquivalents: readonly (readonly [IPair, IPair])[] = [
      [[-2, 32767], [2, 32767]],
      [[-20000, -32767], [20000, -32767]],
      [[32767, -2], [32767, 2]],
      [[-32767, -12345], [-32767, 12345]],
      [[-32767, -32767], [32767, 32767]],
      [[-32767, 32767], [32767, 32767]],
      [[32767, -32767], [32767, 32767]],
      [[-32768, 32767], [32767, 32767]],
    ];
    for (const [folded, canonical] of foldedEquivalents) {
      const decoded: Float32Array = decode([folded]);
      assert.deepEqual(decoded, decode([canonical]));
      assert.deepEqual([...encode(decoded)], canonical);
    }
  });
});
