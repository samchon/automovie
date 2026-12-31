import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieGeometrySpectralField } from "../../random/AutoMovieGeometrySpectralField";
import { drawSpectralWaves } from "./drawSpectralWaves";

const spectrum: AutoMovieGeometrySpectralField.ISpectrum = {
  density: (): number => 1,
  dispersion: (k: number): number => 10 * k,
  lowest: 1,
  highest: 4,
  count: 2,
  direction: { x: 2, y: 0, z: 0 },
  spread: 0,
  seed: "0123456789abcdef",
};

describe("drawSpectralWaves", () => {
  test("splits the band geometrically and centres each wavenumber", () => {
    // Bands [1, 2] and [2, 4]: wavenumbers sqrt 2 and sqrt 8 along +X.
    const waves: AutoMovieGeometrySpectralField.IWave[] = drawSpectralWaves(spectrum);
    assert.equal(waves.length, 2);
    [Math.SQRT2, Math.sqrt(8)].forEach((k: number, i: number): void => {
      assert.ok(Math.abs(waves[i]!.vector.x - k) <= 1e-15);
      assert.ok(Math.abs(waves[i]!.vector.y) <= 1e-15);
      assert.ok(Math.abs(waves[i]!.vector.z) <= 1e-15);
      assert.ok(Math.abs(waves[i]!.frequency - 10 * k) <= 1e-14);
    });
  });

  test("sets each amplitude from twice the band variance", () => {
    // A unit density gives variances 1 and 2: amplitudes sqrt 2 and 2.
    const waves: AutoMovieGeometrySpectralField.IWave[] = drawSpectralWaves(spectrum);
    assert.ok(Math.abs(waves[0]!.amplitude - Math.SQRT2) <= 1e-15);
    assert.ok(Math.abs(waves[1]!.amplitude - 2) <= 1e-15);
  });

  test("draws phases in [0, 2 pi) repeatably from the seed", () => {
    const first: AutoMovieGeometrySpectralField.IWave[] = drawSpectralWaves(spectrum);
    const again: AutoMovieGeometrySpectralField.IWave[] = drawSpectralWaves(spectrum);
    const other: AutoMovieGeometrySpectralField.IWave[] = drawSpectralWaves({
      ...spectrum,
      seed: "fedcba9876543210",
    });
    for (const wave of first) assert.ok(wave.phase >= 0 && wave.phase < 2 * Math.PI);
    assert.deepEqual(first, again);
    assert.notDeepEqual(
      first.map((wave) => wave.phase),
      other.map((wave) => wave.phase),
    );
  });

  test("draws phase i at counter 2i and heading i at 2i + 1 of the seed's spectral stream", () => {
    // The published algorithms in exact integers, with no operation of this package.
    const word: bigint = 0xffffffffn;
    const fnv1a64 = (bytes: Iterable<number>): bigint => {
      let hash: bigint = 0xcbf29ce484222325n;
      for (const byte of bytes)
        hash = ((hash ^ BigInt(byte)) * 0x100000001b3n) % 2n ** 64n;
      return hash;
    };
    const philox = (counter: readonly bigint[], key: readonly bigint[]): readonly bigint[] => {
      let block: readonly bigint[] = counter;
      for (let round: bigint = 0n; round < 10n; ++round) {
        const first: bigint = 0xd2511f53n * block[0]!;
        const second: bigint = 0xcd9e8d57n * block[2]!;
        block = [
          (second >> 32n) ^ block[1]! ^ ((key[0]! + round * 0x9e3779b9n) & word),
          second & word,
          (first >> 32n) ^ block[3]! ^ ((key[1]! + round * 0xbb67ae85n) & word),
          first & word,
        ];
      }
      return block;
    };
    const text = (value: string): Uint8Array => new TextEncoder().encode(value);
    // The reference vectors of FNV and of Random123 check the two before they judge the draw.
    assert.equal(fnv1a64(text("foobar")), 0x85944171f73967e8n);
    assert.deepEqual(
      philox([0x243f6a88n, 0x85a308d3n, 0x13198a2en, 0x03707344n], [0xa4093822n, 0x299f31d0n]),
      [0xd16cfe09n, 0x94fdccebn, 0x5001e420n, 0x24126ea1n],
    );

    // The seed and the name of the stream, each closed by 0xff, key the block low word first.
    const key: bigint = fnv1a64([...text("0123456789abcdef"), 0xff, ...text("spectral-field"), 0xff]);
    // The first 27 and 26 high bits of a block are a fraction of 53 bits.
    const uniform = (index: number): number => {
      const [high, low] = philox([BigInt(index), 0n, 0n, 0n], [key & word, key >> 32n]);
      return Number(((high! >> 5n) << 26n) + (low! >> 6n)) / 2 ** 53;
    };

    // A level surface turns +X about +Y toward -Z, and one that faces +Z turns it toward +Y.
    const surfaces = [
      { normal: undefined, side: { x: 0, y: 0, z: -1 } },
      { normal: { x: 0, y: 0, z: 3 }, side: { x: 0, y: 1, z: 0 } },
    ];
    for (const { normal, side } of surfaces)
      for (const spread of [0, 40, 180]) {
        const waves: AutoMovieGeometrySpectralField.IWave[] = drawSpectralWaves({
          ...spectrum, highest: 16, count: 4, normal, spread,
        });
        assert.equal(waves.length, 4);
        for (const [i, { vector, phase }] of waves.entries()) {
          assert.equal(phase, 2 * Math.PI * uniform(2 * i), `phase ${i}`);
          // A fraction of 0 stands at one end of the spread, and 1 at the other.
          const turn: number = ((2 * uniform(2 * i + 1) - 1) * spread * Math.PI) / 180;
          // The bands [1, 2], [2, 4], [4, 8] and [8, 16] have their middles at sqrt 2 times 2^i.
          const wavenumber: number = Math.SQRT2 * 2 ** i;
          const expected = {
            x: wavenumber * Math.cos(turn),
            y: wavenumber * Math.sin(turn) * side.y,
            z: wavenumber * Math.sin(turn) * side.z,
          };
          // The angle, its half, their sines and the turn each round by a few 2^-53.
          for (const axis of ["x", "y", "z"] as const)
            assert.ok(
              Math.abs(vector[axis] - expected[axis]) <= 1e-14 * wavenumber,
              JSON.stringify({ i, spread, axis, actual: vector[axis], expected: expected[axis] }),
            );
        }
      }
  });

  test("keeps every wave vector square to the spread axis", () => {
    // Without a normal the surface is level, so turned vectors stay in the XZ
    // plane with their wavenumber.
    const waves: AutoMovieGeometrySpectralField.IWave[] = drawSpectralWaves({
      ...spectrum,
      spread: 40,
      count: 6,
    });
    for (const wave of waves) assert.ok(Math.abs(wave.vector.y) <= 1e-14);
    // On an upright surface they stay in it, and they do spread there.
    const upright: AutoMovieGeometrySpectralField.IWave[] = drawSpectralWaves({
      ...spectrum,
      normal: { x: 0, y: 0, z: 3 },
      spread: 40,
      count: 6,
    });
    for (const wave of upright) assert.ok(Math.abs(wave.vector.z) <= 1e-14);
    assert.ok(upright.some((wave) => Math.abs(wave.vector.y) > 0.1 * Math.abs(wave.vector.x)));
  });
});
