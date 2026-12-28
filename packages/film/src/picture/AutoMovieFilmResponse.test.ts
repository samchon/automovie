import assert from "node:assert/strict";
import type { AutoMovieToneMapping, IAutoMovieFilmOptics, IAutoMoviePlanFilmSamples } from "@automovie/interface";
import { test, vi } from "vitest";
import { AutoMovieFilmResponse } from "./AutoMovieFilmResponse";

test("Keep valid lens sample indices representable across the signed boundary", () => {
  const counts: number[] = [];
  const recorded: number[] = [];
  const signed = Int32Array;
  const unsigned = Uint32Array;
  const allocations: (Int32Array | Uint32Array)[] = [];
  for (const Type of [signed, unsigned] as const)
    vi.stubGlobal(Type.name, new Proxy(Type, {
      construct(target, args) {
        const table = Reflect.construct(target, args);
        allocations.push(table);
        return table;
      },
    }));
  try {
    for (const samples of [8, 16]) {
      const lens = { fNumber: 2, focusDistance: 4 };
      const optics = { ev100: 1, toneMapping: "none" as const, samples, lens };
      const request = { seconds: 0, fps: 24, fovY: 45, optics };
      const plan = AutoMovieFilmResponse.planAutoMovieFilmSamples(request);
      assert.deepEqual(plan.map(({ point }) => point), Array.from({ length: samples }, (_, i) => i));
      counts.push(allocations.length);
      allocations.length = 0;
      const both = AutoMovieFilmResponse.planAutoMovieFilmSamples({
        ...request, optics: { ...optics, shutter: { angle: 90 } },
      });
      assert.equal(new Set(both.map(({ point }) => point)).size, samples);
      assert.equal(allocations.length, 1);
      const table = allocations.pop()!;
      assert.equal(table.length, samples);
      for (const point of [0x7fff_ffff, 0x8000_0000, 0xffff_fffe]) {
        table[0] = point;
        recorded.push(table[0]!);
      }
    }
    assert.deepEqual(recorded, [
      0x7fff_ffff, 0x8000_0000, 0xffff_fffe,
      0x7fff_ffff, 0x8000_0000, 0xffff_fffe,
    ]);
    assert.deepEqual(counts, [0, 0]);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("slow shutters retain finite midpoint times when only a product overflows", (): void => {
  for (const fps of [24, 1e-308])
    for (const samples of [3, 8]) {
      const plan = AutoMovieFilmResponse.planAutoMovieFilmSamples({
        seconds: 0, fps, fovY: 45, optics: { ev100: 1, toneMapping: "none", samples, shutter: { angle: 180 } },
      });
      for (const [i, { seconds, eye }] of plan.entries()) {
        // Compare dimensionless offsets in frames, allowing roundoff in the division and rescaling.
        assert.ok(Math.abs(seconds * fps + (samples - i - 0.5) / (2 * samples)) < 4 * Number.EPSILON);
        assert.equal(eye, null);
      }
    }
});

test("narrow apertures preserve finite disk offsets when the focal length alone overflows", (): void => {
  const lens = { fNumber: 64, focusDistance: 3 };
  const plan = AutoMovieFilmResponse.planAutoMovieFilmSamples({
    seconds: 2, fps: 24, fovY: 1e-310, optics: { ev100: 1, toneMapping: "none", samples: 4, lens },
  });
  const edge = plan[0]!;
  assert.equal(edge.point, 0);
  // The first corner maps to (-1,-1)/sqrt(2). At this scale tan(x) rounds to x.
  // Compare the products with fovY to avoid overflowing the reference as well.
  const extent = -0.006 * 360 * Math.SQRT1_2 / (Math.PI * lens.fNumber);
  assert.ok(edge.eye);
  for (const axis of [edge.eye.x, edge.eye.y])
    assert.ok(Math.abs(axis * 1e-310 - extent) < 1e-12, String(axis));
  for (const { seconds, eye } of plan) {
    assert.equal(seconds, 2);
    // Every sample stays in the disk. Scale before squaring, with the
    // same allowance for the rounded aperture as at the first corner.
    assert.ok(eye);
    assert.ok(Math.hypot(eye.x * 1e-310, eye.y * 1e-310) <= -extent * Math.SQRT2 + 1e-12);
  }
});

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

  for (const count of [2, 4, 7, 16]) {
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
  // For N = 4, target = 4 * GOLDEN ~= 2.4721 is nearer to 3 than 1, so stride = 3 -> [2, 1, 0, 3].
  assert.deepEqual(
    points(plan(4, { shutter: { angle: 180 }, lens })),
    [2, 1, 0, 3],
    "4 samples pick nearest coprime stride 3",
  );
  // Subnormal positive fps (lens-only) and subnormal positive fovY (shutter-only) are admitted.
  assert.equal(
    AutoMovieFilmResponse.planAutoMovieFilmSamples({
      seconds: 2,
      fps: Number.MIN_VALUE,
      fovY: 40,
      optics: { ev100: 10, toneMapping: "none", samples: 2, lens },
    }).length,
    2,
  );
  assert.equal(
    AutoMovieFilmResponse.planAutoMovieFilmSamples({
      seconds: 2,
      fps: 24,
      fovY: Number.MIN_VALUE,
      optics: { ev100: 10, toneMapping: "none", samples: 2, shutter: { angle: 180 } },
    }).length,
    2,
  );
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
  for (const badSamples of [0, -1, 1, 1.5, 4_294_967_296, Number.POSITIVE_INFINITY])
    assert.throws(
      (): unknown => plan(badSamples, { lens }),
      /integer within \[2, 4294967295\]/,
      `refuses samples=${String(badSamples)}`,
    );
  for (const badFps of [0, -24, Number.POSITIVE_INFINITY])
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
  for (const badFov of [0, 180, -10, Number.POSITIVE_INFINITY])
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
  // Zero pupil diameter draws everything sharp (greatest finite stop).
  assert.deepEqual(
    AutoMovieFilmResponse.autoMovieFilmLensFromView({
      focus: 8,
      pupilDiameter: 0,
      settings: { aperture: 2, shutter: 1 / 50, iso: 400, circleOfConfusion: 0.025 },
    }),
    { fNumber: Number.MAX_VALUE, focusDistance: 8 },
  );

  // Unrelated camera position and forward axis (+X / +Y diagonal) plus null refusals.
  const sidePos = { x: -3, y: 2, z: 5 };
  const sideFwd = { x: 3, y: 4, z: 0 };
  // Target 10 m along unit forward (0.6, 0.8, 0) from sidePos -> (-3 + 6, 2 + 8, 5) = (3, 10, 5).
  assert.deepEqual(
    AutoMovieFilmResponse.resolveAutoMovieFilmLens({
      intent: { fNumber: 5.6, focus: { x: 3, y: 10, z: 5 } },
      cameraPosition: sidePos,
      cameraForward: sideFwd,
      shotSecond: 0,
    }),
    { fNumber: 5.6, focusDistance: 10 },
  );
  // Missing fNumber, zero forward vector, and out-of-square cubic Bezier easing all return null.
  assert.equal(
    AutoMovieFilmResponse.resolveAutoMovieFilmLens({
      intent: { focus: { x: 3, y: 10, z: 5 } },
      cameraPosition: sidePos,
      cameraForward: sideFwd,
      shotSecond: 0,
    }),
    null,
  );
  assert.equal(
    AutoMovieFilmResponse.resolveAutoMovieFilmLens({
      intent: { fNumber: 2.8, focus: { x: 3, y: 10, z: 5 } },
      cameraPosition: sidePos,
      cameraForward: { x: 0, y: 0, z: 0 },
      shotSecond: 0,
    }),
    null,
  );
  assert.equal(
    AutoMovieFilmResponse.resolveAutoMovieFilmLens({
      intent: {
        ...intent,
        focusPull: {
          ...intent.focusPull,
          easing: { x1: -0.2, y1: 0, x2: 1, y2: 1 },
        },
      },
      cameraPosition,
      cameraForward,
      shotSecond: 2,
    }),
    null,
  );
});

test("respondAutoMovieFilmColor applies picture looks, stops-indexed looks and ASC CDL grades", (): void => {
  const pictureLook: IAutoMovieFilmOptics = {
    ev100: -Math.log2(1.2),
    toneMapping: "none",
    look: {
      input: "picture",
      curves: { size: 2, values: [0, 0, 0, 0.5, 0.5, 0.5] },
    },
  };
  const plain = AutoMovieFilmResponse.respondAutoMovieFilmColor({
    color: [0.5, 0.5, 0.5],
    optics: { ev100: -Math.log2(1.2), toneMapping: "none" },
  });
  const halved = AutoMovieFilmResponse.respondAutoMovieFilmColor({
    color: [0.5, 0.5, 0.5],
    optics: pictureLook,
  });
  for (const ch of [0, 1, 2] as const)
    assert.ok(Math.abs(halved[ch] - plain[ch] * 0.5) < 1e-12);

  // Stops-indexed look reads exposed linear light directly in place of tone curve + sRGB.
  const stopsOptics: IAutoMovieFilmOptics = {
    ev100: -Math.log2(1.2),
    toneMapping: "acesFilmic",
    look: {
      input: { minimum: -2, maximum: 2 },
      curves: { size: 5, values: Array.from({ length: 15 }, (_, i) => Math.floor(i / 3) / 4) },
    },
  };
  const stopsOut = AutoMovieFilmResponse.respondAutoMovieFilmColor({
    color: [1, 2, 0.5],
    optics: stopsOptics,
  });
  assert.ok(
    Math.abs(stopsOut[0] - 0.5) < 1e-12 &&
      Math.abs(stopsOut[1] - 0.75) < 1e-12 &&
      Math.abs(stopsOut[2] - 0.25) < 1e-12,
  );

  // ASC CDL v1.2 grade: slope, offset, power and zero saturation collapse colour to Rec. 709 luma.
  const graded = AutoMovieFilmResponse.respondAutoMovieFilmColor({
    color: [1, 0, 0],
    optics: {
      ev100: -Math.log2(1.2),
      toneMapping: "none",
      grade: {
        slope: { r: 0.5, g: 1, b: 1 },
        offset: { r: 0.1, g: 0, b: 0 },
        power: { r: 2, g: 1, b: 1 },
        saturation: 0,
      },
    },
  });
  const expectedLuma = 0.2126 * 0.6 ** 2;
  for (const ch of [0, 1, 2] as const)
    assert.ok(Math.abs(graded[ch] - expectedLuma) < 1e-12);
});

test("prepareAutoMovieFilmSamples computes aperture disk and shutter offsets once per plan with bit-for-bit parity", (): void => {
  let samplesReads: number = 0;
  let angleReads: number = 0;
  let fNumberReads: number = 0;
  const optics: IAutoMovieFilmOptics = {
    ev100: 10,
    toneMapping: "none",
    get samples(): number {
      ++samplesReads;
      return 16;
    },
    shutter: {
      get angle(): number {
        ++angleReads;
        return 180;
      },
    },
    lens: {
      focusDistance: 3,
      get fNumber(): number {
        ++fNumberReads;
        return 2.8;
      },
    },
  };
  const planned = AutoMovieFilmResponse.prepareAutoMovieFilmSamples({
    fps: 24,
    fovY: 40,
    optics,
  });
  const prepSamplesReads: number = samplesReads;
  const prepAngleReads: number = angleReads;
  const prepFNumberReads: number = fNumberReads;
  assert.ok(prepSamplesReads >= 1 && prepAngleReads >= 1 && prepFNumberReads >= 1);

  for (let frame: number = 0; frame < 50; ++frame) {
    const seconds: number = frame / 24;
    const fast = planned(seconds);
    const direct = AutoMovieFilmResponse.planAutoMovieFilmSamples({
      seconds,
      fps: 24,
      fovY: 40,
      optics: {
        ev100: 10,
        toneMapping: "none",
        samples: 16,
        shutter: { angle: 180 },
        lens: { focusDistance: 3, fNumber: 2.8 },
      },
    });
    assert.equal(fast.length, direct.length);
    for (let k: number = 0; k < fast.length; ++k) {
      assert.ok(Object.is(fast[k]!.seconds, direct[k]!.seconds));
      assert.equal(fast[k]!.point, direct[k]!.point);
      assert.ok(Object.is(fast[k]!.eye!.x, direct[k]!.eye!.x));
      assert.ok(Object.is(fast[k]!.eye!.y, direct[k]!.eye!.y));
    }
  }
  assert.equal(samplesReads, prepSamplesReads);
  assert.equal(angleReads, prepAngleReads);
  assert.equal(fNumberReads, prepFNumberReads);

  // Positive control: a different second shifts sample timestamps while keeping eyes identical.
  const at1 = planned(1);
  const at2 = planned(2);
  assert.notEqual(at1[0]!.seconds, at2[0]!.seconds);
  assert.deepEqual(at1[0]!.eye, at2[0]!.eye);
});
