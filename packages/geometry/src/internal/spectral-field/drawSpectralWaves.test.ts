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
