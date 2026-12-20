import { AutoMovieGeometrySpectralField } from "./AutoMovieGeometrySpectralField";
import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

test("AutoMovieGeometrySpectralField draws travelling waves from a spectrum and sums them in closed form", (): void => {
  // 1.
  const wave: AutoMovieGeometrySpectralField.IWave = {
    amplitude: 2,
    vector: { x: 3, y: 0, z: 0 },
    frequency: 5,
    phase: 0.4,
  };
  const angle: number = 3 * 0.7 - 5 * 0.2 + 0.4;
  const read: AutoMovieGeometrySpectralField.ISample =
    AutoMovieGeometrySpectralField.prepareSample([wave])(
      { x: 0.7, y: 9, z: -4 },
      0.2,
    );
  assert.equal(
    nclose(read.value, 2 * Math.cos(angle), 1e-12) &&
      nclose(read.rate, 10 * Math.sin(angle), 1e-12) &&
      vclose(
        read.gradient,
        { x: -6 * Math.sin(angle), y: 0, z: 0 },
        1e-12,
      ) &&
      vclose(read.shift, { x: -2 * Math.sin(angle), y: 0, z: 0 }, 1e-12),
    true,
    "one wave reads its closed form",
  );

  // 2.
  const spectrum: AutoMovieGeometrySpectralField.ISpectrum = {
    density: (): number => 4,
    dispersion: (wavenumber: number): number => 2 * wavenumber,
    lowest: 1,
    highest: 3,
    count: 12,
    direction: { x: 0, y: 0, z: 2 },
    spread: 30,
    seed: "gust",
  };
  const waves: AutoMovieGeometrySpectralField.IWave[] =
    AutoMovieGeometrySpectralField.draw(spectrum);
  assert.deepEqual(waves.length, 12, "as many waves as asked");
  assert.equal(
    nclose(
      waves.reduce(
        (sum: number, one: AutoMovieGeometrySpectralField.IWave): number =>
          sum + one.amplitude ** 2,
        0,
      ),
      16,
      1e-12,
    ),
    true,
    "the squared amplitudes sum to twice the variance",
  );

  // 3.
  const numbers: number[] = waves.map(
    (one: AutoMovieGeometrySpectralField.IWave): number =>
      Math.hypot(one.vector.x, one.vector.y, one.vector.z),
  );
  assert.equal(
    numbers.every(
      (value: number, i: number): boolean =>
        value > (i === 0 ? 1 : numbers[i - 1]!) && value < 3,
    ),
    true,
    "the wavenumbers increase within the band",
  );
  assert.equal(
    waves.every(
      (one: AutoMovieGeometrySpectralField.IWave, i: number): boolean =>
        nclose(one.frequency, 2 * numbers[i]!, 1e-12) &&
        nclose(one.vector.y, 0, 1e-12) &&
        one.vector.z / numbers[i]! >= Math.cos(Math.PI / 6) - 1e-12,
    ),
    true,
    "each wave carries its dispersion and stays in the level spread",
  );

  // 4.
  assert.equal(
    AutoMovieGeometrySpectralField.draw({ ...spectrum, spread: 0 }).every(
      (one: AutoMovieGeometrySpectralField.IWave, i: number): boolean =>
        vclose(one.vector, { x: 0, y: 0, z: numbers[i]! }, 1e-12),
    ),
    true,
    "no spread draws along the direction",
  );

  // 5.
  assert.deepEqual(
    AutoMovieGeometrySpectralField.draw(spectrum),
    waves,
    "equal seeds draw equal waves",
  );
  assert.equal(
    AutoMovieGeometrySpectralField.draw({ ...spectrum, seed: "lull" }).every(
      (one: AutoMovieGeometrySpectralField.IWave, i: number): boolean =>
        one.phase !== waves[i]!.phase,
    ),
    true,
    "another seed draws other phases",
  );
});
