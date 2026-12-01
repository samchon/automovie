import type {
  AutoMovieToneMapping,
  IAutoMovieFilmOptics,
} from "@automovie/interface";

import { filmResponseMatrix } from "./filmResponseMatrix";
import { clampUnitInterval } from "../../../math/internal/clampUnitInterval";

/*
 * The CPU reference of a film's camera response for one pixel whose glare is
 * already summed in: the encoded and graded value the final pass writes before
 * quantization.
 *
 * Steps, in the final pass's order without its spatial glare step:
 *
 * 1. Exposure and white balance by filmResponseMatrix;
 * 2. The tone curve, three.js's own shader function at unit exposure, since the
 *    matrix already carries the exposure: `"none"` passes the value on,
 *    `"acesFilmic"` is `ACESFilmicToneMapping`, `"agx"` is `AgXToneMapping` and
 *    `"neutral"` is `NeutralToneMapping`, each written out below;
 * 3. Clamping to [0, 1], since the 8-bit output stores nothing outside it and the
 *    encoding is undefined below zero;
 * 4. The sRGB output encoding of IEC 61966-2-1: `12.92 c` up to 0.0031308, else
 *    `1.055 c^(1/2.4) − 0.055`;
 * 5. With a `grade`, the ASC CDL v1.2 operators: `clamp(c × slope + offset, 0,
 *    1)^power` per channel, then `luma + saturation × (c − luma)` with Rec. 709
 *    luma weights (0.2126, 0.7152, 0.0722).
 *
 * The result is not clamped after the grade; the canvas clamps it when it
 * quantizes. `color` is linear Rec. 709 scene light in nits, red, green and
 * blue. The caller admits `optics` first.
 */
export function respondFilmColor(
  props: IRespondFilmColorProps,
): [number, number, number] {
  const m: number[] = filmResponseMatrix(props.optics);
  const [r, g, b]: readonly [number, number, number] = props.color;
  let c: [number, number, number] = toneCurve(props.optics.toneMapping, [
    m[0]! * r + m[1]! * g + m[2]! * b,
    m[3]! * r + m[4]! * g + m[5]! * b,
    m[6]! * r + m[7]! * g + m[8]! * b,
  ]);
  c = [
    encode(clampUnitInterval(c[0])),
    encode(clampUnitInterval(c[1])),
    encode(clampUnitInterval(c[2])),
  ];
  const grade: IAutoMovieFilmOptics.IGrade | undefined = props.optics.grade;
  if (grade === undefined) return c;
  const graded: number[] = c.map(
    (value: number, k: number): number =>
      clampUnitInterval(
        value * channel(grade.slope, k) + channel(grade.offset, k),
      ) ** channel(grade.power, k),
  );
  const luma: number =
    0.2126 * graded[0]! + 0.7152 * graded[1]! + 0.0722 * graded[2]!;
  return [
    luma + grade.saturation * (graded[0]! - luma),
    luma + grade.saturation * (graded[1]! - luma),
    luma + grade.saturation * (graded[2]! - luma),
  ];
}

/*
 * The formulas below transcribe three.js r187
 * `src/renderers/shaders/ShaderChunk/tonemapping_pars_fragment.glsl.js` (MIT),
 * the chunk both the compiled-scene pass and the film's final pass compile, at
 * `toneMappingExposure` 1. Its GLSL `mat3` constants are column-major; each is
 * written here transposed, row by row, for `transform`. A change of the pinned
 * three.js version must re-transcribe them, or the CPU reference and the GPU
 * picture part.
 */

/*
 * The selected curve, applied to the exposed linear colour.
 */
function toneCurve(
  curve: AutoMovieToneMapping,
  color: readonly [number, number, number],
): [number, number, number] {
  switch (curve) {
    case "none":
      return [color[0], color[1], color[2]];
    case "acesFilmic":
      return acesFilmic(color);
    case "agx":
      return agx(color);
    case "neutral":
      return neutral(color);
  }
}

/*
 * `ACESFilmicToneMapping`: the fit of the ACES reference rendering and output
 * transforms, `saturate(Out · RRTAndODTFit(In · c / 0.6))`, whose 1 / 0.6 is
 * three.js's brightening for a brighter viewing environment.
 */
function acesFilmic(
  color: readonly [number, number, number],
): [number, number, number] {
  const fitted: [number, number, number] = map(
    transform(
      ACES_INPUT,
      map(color, (value: number): number => value / 0.6),
    ),
    (x: number): number =>
      (x * (x + 0.0245786) - 0.000090537) /
      (x * (0.983729 * x + 0.432951) + 0.238081),
  );
  return map(transform(ACES_OUTPUT, fitted), clampUnitInterval);
}

/*
 * `AgXToneMapping`, three.js's port of Filament's AgX, which follows Blender's
 * in Rec. 2020 primaries: inset, log2 encoding over [AGX_MIN_EV, AGX_MAX_EV],
 * the sixth-order fit of the default contrast sigmoid, outset, the 2.2 power
 * back to linear and a clamp as its gamut mapping.
 */
function agx(
  color: readonly [number, number, number],
): [number, number, number] {
  const inset: [number, number, number] = transform(
    AGX_INSET,
    transform(REC709_TO_REC2020, color),
  );
  // The floor keeps log2 off zero and negative values, as the shader does.
  const encoded: [number, number, number] = map(inset, (x: number): number =>
    clampUnitInterval(
      (Math.log2(Math.max(x, 1e-10)) - AGX_MIN_EV) / (AGX_MAX_EV - AGX_MIN_EV),
    ),
  );
  const contrasted: [number, number, number] = map(
    encoded,
    (x: number): number => {
      const x2: number = x * x;
      const x4: number = x2 * x2;
      return (
        15.5 * x4 * x2 -
        40.14 * x4 * x +
        31.96 * x4 -
        6.868 * x2 * x +
        0.4298 * x2 +
        0.1191 * x -
        0.00232
      );
    },
  );
  const linear: [number, number, number] = map(
    transform(AGX_OUTSET, contrasted),
    (x: number): number => Math.max(0, x) ** 2.2,
  );
  return map(transform(REC2020_TO_REC709, linear), clampUnitInterval);
}

/*
 * `NeutralToneMapping`, Khronos PBR Neutral: a toe that lifts the darkest
 * channel by a common offset, then, above a peak of 0.76, a compression of the
 * peak toward one and a desaturation toward the new peak growing with the
 * compression. Both move all three channels by a common scale and offset, so
 * the result keeps the input's hue. Its result is not clamped; step 3 clamps.
 */
function neutral(
  color: readonly [number, number, number],
): [number, number, number] {
  const start: number = 0.8 - 0.04;
  const desaturation: number = 0.15;
  const x: number = Math.min(color[0], color[1], color[2]);
  const offset: number = x < 0.08 ? x - 6.25 * x * x : 0.04;
  const lifted: [number, number, number] = map(
    color,
    (value: number): number => value - offset,
  );
  const peak: number = Math.max(lifted[0], lifted[1], lifted[2]);
  if (peak < start) return lifted;
  const d: number = 1 - start;
  const newPeak: number = 1 - (d * d) / (peak + d - start);
  const g: number = 1 - 1 / (desaturation * (peak - newPeak) + 1);
  const scale: number = newPeak / peak;
  return map(
    lifted,
    (value: number): number => value * scale * (1 - g) + newPeak * g,
  );
}

/*
 * The 3 × 3 row-major `matrix` times `v`.
 */
function transform(
  matrix: readonly number[],
  v: readonly [number, number, number],
): [number, number, number] {
  return [
    matrix[0]! * v[0] + matrix[1]! * v[1] + matrix[2]! * v[2],
    matrix[3]! * v[0] + matrix[4]! * v[1] + matrix[5]! * v[2],
    matrix[6]! * v[0] + matrix[7]! * v[1] + matrix[8]! * v[2],
  ];
}

/*
 * `f` applied to each channel.
 */
function map(
  v: readonly [number, number, number],
  f: (value: number) => number,
): [number, number, number] {
  return [f(v[0]), f(v[1]), f(v[2])];
}

/*
 * The grade's value of `values` for channel `index`: red, green, then blue.
 */
function channel(
  values: IAutoMovieFilmOptics.IChannels,
  index: number,
): number {
  return index === 0 ? values.r : index === 1 ? values.g : values.b;
}

/*
 * The sRGB transfer function of IEC 61966-2-1 for a value in [0, 1].
 */
function encode(value: number): number {
  return value <= 0.0031308
    ? 12.92 * value
    : 1.055 * value ** (1 / 2.4) - 0.055;
}

interface IRespondFilmColorProps {
  /*
   * Linear scene value, nits per channel.
   */
  color: readonly [number, number, number];

  /*
   * The film's optics at the drawn second.
   */
  optics: IAutoMovieFilmOptics;
}

/*
 * `ACESInputMat`: sRGB to XYZ, D65 to D60, AP1 and the RRT saturation.
 */
const ACES_INPUT: readonly number[] = [
  0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777,
];

/*
 * `ACESOutputMat`: the ODT saturation, XYZ, D60 to D65 and sRGB.
 */
const ACES_OUTPUT: readonly number[] = [
  1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276,
  1.07602,
];

/*
 * `LINEAR_SRGB_TO_LINEAR_REC2020`, after ITU-R BT.2407-2017.
 */
const REC709_TO_REC2020: readonly number[] = [
  0.6274, 0.3293, 0.0433, 0.0691, 0.9195, 0.0113, 0.0164, 0.088, 0.8956,
];

/*
 * `LINEAR_REC2020_TO_LINEAR_SRGB`, after ITU-R BT.2407-2017.
 */
const REC2020_TO_REC709: readonly number[] = [
  1.6605, -0.5876, -0.0728, -0.1246, 1.1329, -0.0083, -0.0182, -0.1006, 1.1187,
];

/*
 * `AgXInsetMatrix`.
 */
const AGX_INSET: readonly number[] = [
  0.856627153315983, 0.0951212405381588, 0.0482516061458583, 0.137318972929847,
  0.761241990602591, 0.101439036467562, 0.11189821299995, 0.0767994186031903,
  0.811302368396859,
];

/*
 * `AgXOutsetMatrix`, which three.js generated from Filament's inverse.
 */
const AGX_OUTSET: readonly number[] = [
  1.1271005818144368, -0.11060664309660323, -0.016493938717834573,
  -0.1413297634984383, 1.157823702216272, -0.016493938717834257,
  -0.14132976349843826, -0.11060664309660294, 1.2519364065950405,
];

/*
 * `AgxMinEv` and `AgxMaxEv`: log2 of 2^−10 and 2^6.5 times middle grey 0.18,
 * the range the log encoding maps onto [0, 1].
 */
const AGX_MIN_EV: number = -12.47393;
const AGX_MAX_EV: number = 4.026069;
