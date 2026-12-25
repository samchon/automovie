import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { AutoMovieToneMapping } from "@automovie/interface";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Apply the selected tone curve to an exposed linear Rec. 709 colour at unit
 * exposure, matching the GPU shader chunk compiled for the scene and film final
 * passes.
 *
 * The GLSL `mat3` constants are column-major; each matrix below is stored
 * transposed, row by row, for {@link transform}.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the ACES Filmic, AgX and PBR Neutral tone curves
 */
export function applyToneCurve(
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
 * transforms, `saturate(Out · RRTAndODTFit(In · c / 0.6))`.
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
  return map(
    transform(ACES_OUTPUT, fitted),
    AutoMovieGeometryMath.clampUnitInterval,
  );
}

/*
 * `AgXToneMapping`: AgX in Rec. 2020 primaries: inset, log2 encoding over
 * [AGX_MIN_EV, AGX_MAX_EV], the sixth-order fit of the default contrast
 * sigmoid, outset, the 2.2 power back to linear and a clamp as its gamut
 * mapping.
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
    AutoMovieGeometryMath.clampUnitInterval(
      (AutoMovieGeometryMath.log(Math.max(x, 1e-10)) / Math.LN2 - AGX_MIN_EV) /
        (AGX_MAX_EV - AGX_MIN_EV),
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
    (x: number): number => powBinary64(Math.max(0, x), 2.2),
  );
  return map(
    transform(REC2020_TO_REC709, linear),
    AutoMovieGeometryMath.clampUnitInterval,
  );
}

/*
 * `NeutralToneMapping`, Khronos PBR Neutral: a toe that lifts the darkest
 * channel by a common offset, then, above a peak of 0.76, a compression of
 * the peak toward one and a desaturation toward the new peak growing with the
 * compression.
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

/* The 3 × 3 row-major `matrix` times `v`. */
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

/* `f` applied to each channel. */
function map(
  v: readonly [number, number, number],
  f: (value: number) => number,
): [number, number, number] {
  return [f(v[0]), f(v[1]), f(v[2])];
}

const ACES_INPUT: readonly number[] = [
  0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777,
];

const ACES_OUTPUT: readonly number[] = [
  1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327,
  -0.07276, 1.07602,
];

const REC709_TO_REC2020: readonly number[] = [
  0.6274, 0.3293, 0.0433, 0.0691, 0.9195, 0.0113, 0.0164, 0.088, 0.8956,
];

const REC2020_TO_REC709: readonly number[] = [
  1.6605, -0.5876, -0.0728, -0.1246, 1.1329, -0.0083, -0.0182, -0.1006, 1.1187,
];

const AGX_INSET: readonly number[] = [
  0.856627153315983, 0.0951212405381588, 0.0482516061458583,
  0.137318972929847, 0.761241990602591, 0.101439036467562,
  0.11189821299995, 0.0767994186031903, 0.811302368396859,
];

const AGX_OUTSET: readonly number[] = [
  1.1271005818144368, -0.11060664309660323, -0.016493938717834573,
  -0.1413297634984383, 1.157823702216272, -0.016493938717834257,
  -0.14132976349843826, -0.11060664309660294, 1.2519364065950405,
];

const AGX_MIN_EV: number = -12.47393;

const AGX_MAX_EV: number = 4.026069;
