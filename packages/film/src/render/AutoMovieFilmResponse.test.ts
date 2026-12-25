import assert from "node:assert/strict";
import type { AutoMovieToneMapping, IAutoMovieFilmOptics, IAutoMoviePlanFilmSamples } from "@automovie/interface";
import { test } from "vitest";
import { AutoMovieFilmResponse } from "./AutoMovieFilmResponse";

test("respondFilmColor adapts the Planckian white of the stated temperature to the D65 working white", (): void => {
  const light: [number, number, number] =
    AutoMovieFilmResponse.autoMoviePlanckianWhite(3200);
  const radiance: [number, number, number] = [
    (0.18 * 1000 * light[0]) / Math.PI,
    (0.18 * 1000 * light[1]) / Math.PI,
    (0.18 * 1000 * light[2]) / Math.PI,
  ];
  const optics: IAutoMovieFilmOptics = {
    ev100: Math.log2((1000 * 100) / 250),
    toneMapping: "none",
  };
  function bytes(color: readonly number[]): number[] {
    return color.map((value: number): number =>
      Math.round(Math.min(1, Math.max(0, value)) * 255),
    );
  }
  const warm: number[] = bytes(
    AutoMovieFilmResponse.respondAutoMovieFilmColor({
      color: radiance,
      optics,
    }),
  );
  assert.equal(warm[0]! > warm[2]! + 20, true, "unbalanced is warm");
  const balanced: number[] = bytes(
    AutoMovieFilmResponse.respondAutoMovieFilmColor({
      color: radiance,
      optics: { ...optics, whiteBalance: 3200 },
    }),
  );
  assert.equal(
    Math.max(...balanced) - Math.min(...balanced) <= 2,
    true,
    "balanced is neutral",
  );
  const cool: [number, number, number] =
    AutoMovieFilmResponse.autoMoviePlanckianWhite(12000);
  assert.equal(
    light[0] > light[1] && light[1] > light[2] && cool[2] > cool[0],
    true,
    "3200 K is warm and 12000 K cool",
  );
  const [least, most]: readonly [number, number] = AutoMovieFilmResponse.PLANCKIAN_RANGE;
  assert.deepEqual(
    [0, 1e6].map(AutoMovieFilmResponse.autoMoviePlanckianWhite),
    [least, most].map(AutoMovieFilmResponse.autoMoviePlanckianWhite),
    "a temperature outside the range takes the nearest bound",
  );
});

/**
 * `planFilmSamples` gives each frame's samples a lens point and eye offset when
 * the optics hold a lens, and a time spread when they hold a shutter.
 *
 * Scenarios:
 *
 * 1. A lens alone takes the points 0 .. N - 1 in order.
 * 2. A shutter alone takes no lens point and no eye offset.
 * 3. Both together take a repeatable permutation of 0 .. N - 1 other than the
 *    identity, so time and aperture position are not correlated.
 * 4. Every eye offset lies within the aperture radius 12 mm / tan(fovY / 2) /
 *    fNumber / 2.
 */
test("planFilmSamples gives each frame's samples a lens point and eye offset when the optics hold a lens, and a time spread when they hold a shutter", (): void => {
  const lens: IAutoMovieFilmOptics.ILens = { fNumber: 2.8, focusDistance: 3 };
  function plan(
    samples: number,
    members: Partial<IAutoMovieFilmOptics>,
  ): IAutoMoviePlanFilmSamples.ISample[] {
    return AutoMovieFilmResponse.planAutoMovieFilmSamples({
      seconds: 2,
      fps: 24,
      fovY: 40,
      optics: { ev100: 10, toneMapping: "none", samples, ...members },
    });
  }
  function points(
    samples: IAutoMoviePlanFilmSamples.ISample[],
  ): (number | null)[] {
    return samples.map(
      (sample: IAutoMoviePlanFilmSamples.ISample): number | null =>
        sample.point,
    );
  }

  for (const count of [2, 7, 16]) {
    const identity: number[] = Array.from(
      { length: count },
      (_: unknown, index: number): number => index,
    );
    assert.deepEqual(points(plan(count, { lens })), identity, `${count} samples of a lens alone`);
    assert.ok(plan(count, { shutter: { angle: 180 } }).every(
        (sample: IAutoMoviePlanFilmSamples.ISample): boolean =>
          sample.point === null && sample.eye === null,
      ), `${count} samples of a shutter alone`);
    const both: (number | null)[] = points(
      plan(count, { shutter: { angle: 180 }, lens }),
    );
    assert.ok([...both]
        .sort((a: number | null, b: number | null): number => a! - b!)
        .join() === identity.join() &&
        both.join() !== identity.join() &&
        both.join() ===
          points(plan(count, { shutter: { angle: 180 }, lens })).join(), `${count} samples of both take a permutation`);
  }
  const radius: number = 0.012 / Math.tan((20 * Math.PI) / 180) / 2.8 / 2;
  assert.ok(plan(64, { lens }).every(
      (sample: IAutoMoviePlanFilmSamples.ISample): boolean =>
        sample.eye !== null &&
        Math.hypot(sample.eye.x, sample.eye.y) <= radius * (1 + 1e-12),
    ), "every eye lies on the aperture");

  assert.throws(
    (): unknown =>
      AutoMovieFilmResponse.planAutoMovieFilmSamples({
        seconds: 2,
        fps: 24,
        fovY: 40,
        optics: { ev100: 10, toneMapping: "none" },
      }),
    /no samples/,
  );
  for (const badSamples of [0, -1, Number.NaN, 1, 1.5, Number.POSITIVE_INFINITY])
    assert.throws(
      (): unknown => plan(badSamples, { lens }),
      /integer of at least 2/,
      `refuses samples=${String(badSamples)}`,
    );
  for (const badFps of [0, -24, Number.NaN, Number.POSITIVE_INFINITY])
    assert.throws(
      (): unknown =>
        AutoMovieFilmResponse.planAutoMovieFilmSamples({
          seconds: 2,
          fps: badFps,
          fovY: 40,
          optics: { ev100: 10, toneMapping: "none", samples: 4, lens },
        }),
      /fps/,
      `refuses fps=${String(badFps)}`,
    );
  for (const badFov of [0, 180, -10, Number.NaN, Number.POSITIVE_INFINITY])
    assert.throws(
      (): unknown =>
        AutoMovieFilmResponse.planAutoMovieFilmSamples({
          seconds: 2,
          fps: 24,
          fovY: badFov,
          optics: { ev100: 10, toneMapping: "none", samples: 4, lens },
        }),
      /fovY/,
      `refuses fovY=${String(badFov)}`,
    );
});

type Rgb = [number, number, number];

type ToneSample = "grey" | "shadow" | "ember" | "sky";

const TONE_SAMPLES: Record<ToneSample, Rgb> = {
  grey: [0.18, 0.18, 0.18],
  shadow: [0.02, 0.01, 0.005],
  ember: [4, 0.4, 0.05],
  sky: [0.1, 0.2, 6],
};

/** Evaluated independently from the column-major GLSL in three.js r187. */
const TONE_REFERENCES: readonly { curve: AutoMovieToneMapping; sample: ToneSample; expected: Rgb }[] = [
  { curve: "acesFilmic", sample: "grey", expected: [0.49898778363216206, 0.4989877836321622, 0.4989854753429978] },
  { curve: "agx", sample: "grey", expected: [0.5005479114395046, 0.5004979845313973, 0.5004945413996932] },
  { curve: "neutral", sample: "grey", expected: [0.41002090229764787, 0.41002090229764787, 0.41002090229764787] },
  { curve: "acesFilmic", sample: "shadow", expected: [0.07400694112280226, 0.03199712156057818, 0.012288854099311276] },
  { curve: "agx", sample: "shadow", expected: [0.13801228139021401, 0.06730252624935162, 0.022777463970228447] },
  { curve: "neutral", sample: "shadow", expected: [0.1291474431258032, 0.06250552271306303, 0.002018750000000002] },
  { curve: "acesFilmic", sample: "ember", expected: [0.9999999999999999, 0.8146414135948662, 0.5109591669572786] },
  { curve: "agx", sample: "ember", expected: [0.9999999999999999, 0.7347162958385889, 0.605866661438401] },
  { curve: "neutral", sample: "ember", expected: [0.9926154021245365, 0.6394525164307998, 0.5896438324446598] },
  { curve: "acesFilmic", sample: "sky", expected: [0.7586758669571483, 0.6147456439289629, 0.9999999999999999] },
  { curve: "agx", sample: "sky", expected: [0.6495971058922253, 0.7649804891419841, 0.9999999999999999] },
  { curve: "neutral", sample: "sky", expected: [0.6860008736763656, 0.6928124630644026, 0.9953311334382869] },
];

/** Respond at an exposure of 1.2 so 0.18 grey reaches the curves' reference input. */
function respondTone(toneMapping: AutoMovieToneMapping, color: Rgb): Rgb {
  return AutoMovieFilmResponse.respondAutoMovieFilmColor({ color, optics: { ev100: -Math.log2(1.2), toneMapping } });
}

/** Undo the sRGB transfer. */
function decodeSrgb(encoded: number): number {
  return encoded <= 0.04045 ? encoded / 12.92 : ((encoded + 0.055) / 1.055) ** 2.4;
}

/** Opponent hue, independent of a common channel scale and offset. */
function opponentHue(color: readonly number[]): number {
  const [red, green, blue]: readonly number[] = color;
  return (Math.atan2(Math.sqrt(3) * (green! - blue!), 2 * red! - green! - blue!) * 180) / Math.PI;
}

test("respondAutoMovieFilmColor maps neutral, shadow and saturated colours to the reference tone curves", (): void => {
  for (const { curve, sample, expected } of TONE_REFERENCES) {
    const observed: Rgb = respondTone(curve, TONE_SAMPLES[sample]);
    for (const channel of [0, 1, 2] as const)
      assert.ok(
        Math.abs(observed[channel] - expected[channel]) < 1e-12,
        `${curve} ${sample} channel ${channel}: ${observed[channel]} != ${expected[channel]}`,
      );
  }
});

test("respondAutoMovieFilmColor keeps the linear hue of saturated highlights under neutral tone mapping", (): void => {
  for (const sample of ["ember", "sky"] as const) {
    const expected: number = opponentHue(TONE_SAMPLES[sample]);
    const neutral: number = opponentHue(respondTone("neutral", TONE_SAMPLES[sample]).map(decodeSrgb));
    const aces: number = opponentHue(respondTone("acesFilmic", TONE_SAMPLES[sample]).map(decodeSrgb));
    assert.ok(Math.abs(neutral - expected) < 1e-9, `${sample} neutral hue`);
    assert.ok(Math.abs(aces - expected) > 10, `${sample} ACES hue shift`);
  }
});

test("resolveAutoMovieFilmLens resolves static focus, linear focusPull, behind-camera rejection and view projection", (): void => {
  const cameraPosition = { x: 0, y: 1.6, z: 4 };
  const cameraForward = { x: 0, y: 0, z: -2 };
  const intent = {
    fNumber: 2.8,
    focus: { x: 0, y: 1.6, z: 1 },
    focusPull: { start: 1, end: 3, to: { x: 0, y: 1.6, z: -1 } },
  };
  assert.deepEqual(
    AutoMovieFilmResponse.resolveAutoMovieFilmLens({
      intent,
      cameraPosition,
      cameraForward,
      shotSecond: 0.5,
    }),
    { fNumber: 2.8, focusDistance: 3 },
  );
  assert.deepEqual(
    AutoMovieFilmResponse.resolveAutoMovieFilmLens({
      intent,
      cameraPosition,
      cameraForward,
      shotSecond: 2,
    }),
    { fNumber: 2.8, focusDistance: 4 },
  );
  assert.deepEqual(
    AutoMovieFilmResponse.resolveAutoMovieFilmLens({
      intent,
      cameraPosition,
      cameraForward,
      shotSecond: 4,
    }),
    { fNumber: 2.8, focusDistance: 5 },
  );
  // A quarter of the way at half of the time.
  assert.deepEqual(
    AutoMovieFilmResponse.resolveAutoMovieFilmLens({
      intent: { ...intent, focusPull: { ...intent.focusPull, easing: "easeIn" } },
      cameraPosition,
      cameraForward,
      shotSecond: 2,
    }),
    { fNumber: 2.8, focusDistance: 3.5 },
  );
  assert.equal(
    AutoMovieFilmResponse.resolveAutoMovieFilmLens({
      intent: { focus: { x: 0, y: 1.6, z: 5 }, fNumber: 2.8 },
      cameraPosition,
      cameraForward,
      shotSecond: 0,
    }),
    null,
  );
  assert.equal(
    AutoMovieFilmResponse.resolveAutoMovieFilmLens({
      intent: { focus: null, fNumber: 2.8 },
      cameraPosition,
      cameraForward,
      shotSecond: 0,
    }),
    null,
  );
  assert.deepEqual(
    AutoMovieFilmResponse.autoMovieFilmLensFromView({
      focus: 3.5,
      settings: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
    }),
    { fNumber: 4, focusDistance: 3.5 },
  );
});
