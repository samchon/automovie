import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreSpectralField } from "../index";

test("AutoMovieCoreSpectralField draws travelling waves from a spectrum and sums them in closed form", (): void => {
  // 1.
  const wave: AutoMovieCoreSpectralField.IWave = {
    amplitude: 2,
    vector: { x: 3, y: 0, z: 0 },
    frequency: 5,
    phase: 0.4,
  };
  const angle: number = 3 * 0.7 - 5 * 0.2 + 0.4;
  const read: AutoMovieCoreSpectralField.ISample =
    AutoMovieCoreSpectralField.prepareSample([wave])(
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
  const spectrum: AutoMovieCoreSpectralField.ISpectrum = {
    density: (): number => 4,
    dispersion: (wavenumber: number): number => 2 * wavenumber,
    lowest: 1,
    highest: 3,
    count: 12,
    direction: { x: 0, y: 0, z: 2 },
    spread: 30,
    seed: "gust",
  };
  const waves: AutoMovieCoreSpectralField.IWave[] =
    AutoMovieCoreSpectralField.draw(spectrum);
  assert.deepEqual(waves.length, 12, "as many waves as asked");
  assert.equal(
    nclose(
      waves.reduce(
        (sum: number, one: AutoMovieCoreSpectralField.IWave): number =>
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
    (one: AutoMovieCoreSpectralField.IWave): number =>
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
      (one: AutoMovieCoreSpectralField.IWave, i: number): boolean =>
        nclose(one.frequency, 2 * numbers[i]!, 1e-12) &&
        nclose(one.vector.y, 0, 1e-12) &&
        one.vector.z / numbers[i]! >= Math.cos(Math.PI / 6) - 1e-12,
    ),
    true,
    "each wave carries its dispersion and stays in the level spread",
  );

  // 4.
  assert.equal(
    AutoMovieCoreSpectralField.draw({ ...spectrum, spread: 0 }).every(
      (one: AutoMovieCoreSpectralField.IWave, i: number): boolean =>
        vclose(one.vector, { x: 0, y: 0, z: numbers[i]! }, 1e-12),
    ),
    true,
    "no spread draws along the direction",
  );

  // 5.
  assert.deepEqual(
    AutoMovieCoreSpectralField.draw(spectrum),
    waves,
    "equal seeds draw equal waves",
  );
  assert.equal(
    AutoMovieCoreSpectralField.draw({ ...spectrum, seed: "lull" }).every(
      (one: AutoMovieCoreSpectralField.IWave, i: number): boolean =>
        one.phase !== waves[i]!.phase,
    ),
    true,
    "another seed draws other phases",
  );
});
