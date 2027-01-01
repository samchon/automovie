import { AutoMovieGeometrySpectralField } from "./AutoMovieGeometrySpectralField";
import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

test("AutoMovieGeometrySpectralField reuses band edges and draws spatial modes without dispersion", () => {
  for (const count of [8, 16]) {
    let calls = 0;
    let edges = 0;
    const spectrum = {
      density: (k: number) => 1 / (1 + k),
      dispersion(k: number) {
        ++calls;
        return Math.sqrt(k);
      },
      get lowest() {
        ++edges;
        return 0.125;
      },
      highest: 13,
      count,
      direction: { x: 1, y: 2, z: 4 },
      normal: { x: 0, y: 1, z: 0 },
      spread: 73,
      seed: "spatial",
    };
    const full = AutoMovieGeometrySpectralField.draw(spectrum);
    assert.equal(calls, count);
    assert.ok(edges <= count + 1, JSON.stringify({ count, edges }));
    calls = edges = 0;
    const spatial = AutoMovieGeometrySpectralField.drawSpatial(spectrum);
    assert.equal(calls, 0);
    assert.ok(edges <= count + 1);
    assert.deepEqual(spatial, full.map(({ amplitude, vector, phase }) => ({ amplitude, vector, phase })));
  }
});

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

test("spectral draws keep the declared mean direction, normal plane, spread and total energy", (): void => {
  const density: number = 4;
  const lowest: number = 1;
  const highest: number = 3;
  const spreadDegrees: number = 30;
  const count: number = 64;
  const spectrum: AutoMovieGeometrySpectralField.ISpectrum = {
    density: (): number => density,
    dispersion: (k: number): number => k,
    lowest,
    highest,
    count,
    direction: { x: 0, y: 0, z: 1 },
    normal: { x: 0, y: 1, z: 0 },
    spread: spreadDegrees,
    seed: "moments",
  };
  const waves: readonly AutoMovieGeometrySpectralField.IWave[] = AutoMovieGeometrySpectralField.draw(spectrum);
  const variance: number = density * (highest - lowest);
  const energy: number = waves.reduce((sum, wave) => sum + wave.amplitude ** 2, 0);
  assert.ok(Math.abs(energy - 2 * variance) <= 1e-12, `energy ${energy} vs ${2 * variance}`);
  const angle: number = (spreadDegrees * Math.PI) / 180;
  const expectedCos: number = Math.sin(angle) / angle;
  const cosVariance: number = 0.5 + Math.sin(2 * angle) / (4 * angle) - expectedCos * expectedCos;
  const sinVariance: number = 0.5 - Math.sin(2 * angle) / (4 * angle);
  // Four standard errors for a count-sized sample of bounded headings.
  const cosBound: number = 4 * Math.sqrt(cosVariance / count);
  const sinBound: number = 4 * Math.sqrt(sinVariance / count);
  const moments = (list: readonly AutoMovieGeometrySpectralField.IWave[]) => {
    let x: number = 0, y: number = 0, z: number = 0, weight: number = 0;
    for (const wave of list) {
      const length: number = Math.hypot(wave.vector.x, wave.vector.y, wave.vector.z);
      assert.ok(length > 0, "nonzero wavevector");
      // Normalized heading, not the unnormalized wavevector.
      x += wave.amplitude * (wave.vector.x / length);
      y += wave.amplitude * (wave.vector.y / length);
      z += wave.amplitude * (wave.vector.z / length);
      weight += wave.amplitude;
    }
    return { x: x / weight, y: y / weight, z: z / weight };
  };
  for (const wave of waves) {
    const length: number = Math.hypot(wave.vector.x, wave.vector.y, wave.vector.z);
    const hy: number = wave.vector.y / length;
    const hz: number = wave.vector.z / length;
    assert.ok(Math.abs(wave.vector.y) <= 1e-12, "absolute normal plane");
    assert.ok(Math.abs(hy) <= 1e-12, "normalized normal plane");
    assert.ok(hz >= Math.cos(angle) - 1e-12, "spread cone");
    assert.ok(wave.frequency >= lowest && wave.frequency <= highest, "frequency band");
    assert.ok(Math.abs(length - wave.frequency) <= 1e-12 * wave.frequency, "wavevector magnitude is wavenumber");
  }
  const mean = moments(waves);
  assert.ok(Math.abs(mean.y) <= 1e-12, "mean lies in the wave plane");
  assert.ok(mean.z >= expectedCos - cosBound && mean.z <= expectedCos + cosBound,
    `mean z ${mean.z} vs ${expectedCos} ± ${cosBound}`);
  assert.ok(Math.abs(mean.x) <= sinBound, `mean x ${mean.x} vs ±${sinBound}`);
  assert.deepEqual(AutoMovieGeometrySpectralField.draw(spectrum), waves, "repeatable");

  // Collapsed control: zero spread puts every normalized heading exactly on the direction.
  const collapsed = AutoMovieGeometrySpectralField.draw({ ...spectrum, spread: 0, count: 16 });
  for (const wave of collapsed) {
    const length: number = Math.hypot(wave.vector.x, wave.vector.y, wave.vector.z);
    assert.equal(wave.vector.x / length, 0);
    assert.equal(wave.vector.y / length, 0);
    assert.equal(wave.vector.z / length, 1);
  }
  // Biased control: a cone of headings biased away from the declared direction fails the same bounds.
  const biased = Array.from({ length: count }, () => ({
    amplitude: 1,
    vector: { x: Math.sin(angle) * 2, y: 0, z: Math.cos(angle) },
    frequency: 1,
    phase: 0,
  }));
  const biasedMean = moments(biased);
  assert.ok(biasedMean.x > sinBound || biasedMean.z < expectedCos - cosBound,
    `biased control ${biasedMean.x}, ${biasedMean.z}`);
});

test("AutoMovieGeometrySpectralField handles arbitrary directions, normals, wide bands and zero-wave/zero-vector cases", (): void => {
  const empty: AutoMovieGeometrySpectralField.ISample =
    AutoMovieGeometrySpectralField.prepareSample([])({ x: 3, y: -2, z: 5 }, 1.5);
  assert.deepEqual(empty, {
    value: 0,
    rate: 0,
    gradient: { x: 0, y: 0, z: 0 },
    shift: { x: 0, y: 0, z: 0 },
  });

  const dcWave: AutoMovieGeometrySpectralField.ISample =
    AutoMovieGeometrySpectralField.prepareSample([
      { amplitude: 3, vector: { x: 0, y: 0, z: 0 }, frequency: 0, phase: 0 },
    ])({ x: 10, y: -4, z: 2 }, 7);
  assert.equal(nclose(dcWave.value, 3, 1e-12), true);
  assert.equal(dcWave.rate, 0);
  assert.deepEqual(dcWave.gradient, { x: 0, y: 0, z: 0 });
  assert.deepEqual(dcWave.shift, { x: 0, y: 0, z: 0 });

  const configurations: readonly {
    readonly direction: { x: number; y: number; z: number };
    readonly normal?: { x: number; y: number; z: number };
    readonly lowest: number;
    readonly highest: number;
    readonly spread: number;
  }[] = [
    { direction: { x: 0, y: 5, z: 0 }, lowest: 0.02, highest: 20, spread: 45 },
    {
      direction: { x: 1, y: -2, z: 2 },
      normal: { x: 2, y: 1, z: 0 },
      lowest: 0.5,
      highest: 8,
      spread: 25,
    },
    {
      direction: { x: -3, y: 0, z: 4 },
      normal: { x: 0, y: 0, z: 1 },
      lowest: 0.1,
      highest: 1,
      spread: 180,
    },
  ];
  for (const config of configurations) {
    const drawn: AutoMovieGeometrySpectralField.IWave[] =
      AutoMovieGeometrySpectralField.draw({
        density: (): number => 1,
        dispersion: (k: number): number => 3 * k,
        lowest: config.lowest,
        highest: config.highest,
        count: 6,
        direction: config.direction,
        normal: config.normal,
        spread: config.spread,
        seed: "axis-check",
      });
    assert.equal(drawn.length, 6);
    const totalEnergy: number = drawn.reduce(
      (sum: number, w: AutoMovieGeometrySpectralField.IWave): number =>
        sum + w.amplitude * w.amplitude,
      0,
    );
    assert.equal(
      nclose(totalEnergy, 2 * (config.highest - config.lowest), 1e-9),
      true,
    );
    const sample = AutoMovieGeometrySpectralField.prepareSample(drawn)(
      { x: 0.5, y: -0.25, z: 1.25 },
      0.4,
    );
    assert.equal(Number.isFinite(sample.value), true);
    assert.equal(Number.isFinite(sample.rate), true);
    assert.equal(
      Number.isFinite(sample.gradient.x) &&
        Number.isFinite(sample.gradient.y) &&
        Number.isFinite(sample.gradient.z),
      true,
    );
    assert.equal(
      Number.isFinite(sample.shift.x) &&
        Number.isFinite(sample.shift.y) &&
        Number.isFinite(sample.shift.z),
      true,
    );
  }
});
