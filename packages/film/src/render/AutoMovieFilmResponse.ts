import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryRec709Xyz,
} from "@automovie/geometry";
import type {
  AutoMovieToneMapping,
  IAutoMovieCameraIntent,
  IAutoMovieFilmLook,
  IAutoMovieFilmOptics,
  IAutoMovieFilmView,
  IAutoMoviePlanFilmSamples,
  IAutoMovieVector3,
} from "@automovie/interface";

import { applyFilmLook } from "../internal/render/applyFilmLook";
import { filmLensFromView } from "../internal/render/filmLensFromView";
import { resolveFilmLens } from "../internal/render/resolveFilmLens";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/** Public operations for Auto Movie Engine Film Response. */
export namespace AutoMovieFilmResponse {
  /** Input for resolving lens depth-of-field parameters from directorial camera intent. */
  export interface IResolveFilmLensInput {
    /** Directorial camera intent carrying fNumber, focus, and optional focusPull. */
    readonly intent: Pick<
      IAutoMovieCameraIntent,
      "focus" | "focusPull" | "fNumber"
    >;
    /** World camera position in metres at the sampled instant. */
    readonly cameraPosition: IAutoMovieVector3;
    /** World camera forward direction vector at the sampled instant (need not be pre-normalized). */
    readonly cameraForward: IAutoMovieVector3;
    /** Shot-local time in seconds. */
    readonly shotSecond: number;
  }

  /**
   * Resolve directorial camera intent into lens depth-of-field parameters at
   * one shot second, returning null when the intent omits fNumber or focus, or
   * when the resolved target lies on or behind the camera plane.
   */
  export function resolveAutoMovieFilmLens(
    input: IResolveFilmLensInput,
  ): IAutoMovieFilmOptics.ILens | null {
    return resolveFilmLens(input);
  }

  /**
   * Project a compiled film view's solved focus and aperture onto IAutoMovieFilmOptics.ILens.
   *
   * A `pupilDiameter` of zero draws everything sharp.
   */
  export function autoMovieFilmLensFromView(
    view: Pick<IAutoMovieFilmView, "focus" | "settings"> & Partial<Pick<IAutoMovieFilmView, "pupilDiameter">>,
  ): IAutoMovieFilmOptics.ILens {
    return filmLensFromView(view);
  }

  /**
   * The linear part of a film's camera response, as one row-major 3 × 3 matrix
   * applied to linear Rec. 709 scene values: the exposure scale times the white
   * balance.
   *
   * The exposure scale is `1 / (1.2 × 2^ev100)`, the saturation-based mapping
   * of ISO 12232:2019 with its 78 / (100 × 0.65) factor written as 1.2. With a
   * `whiteBalance`, the matrix also maps the Planckian white of that
   * temperature ({@link AutoMovieFilmResponse.autoMoviePlanckianWhite})
   * to the D65 working white by complete von Kries adaptation in the CAT02 cone
   * space (CIE 159:2004):
   * `RGB ← XYZ · CAT02⁻¹ · diag(LMS_D65 / LMS_K) · CAT02 · XYZ ← RGB`. Both
   * whites have unit luminance, so a neutral surface keeps its luminance when
   * it is balanced.
   *
   * Exposure and white balance are both linear, and so is the glare that
   * follows them in the final pass, so the final pass applies this one matrix
   * to the scene value and to its glare alike.
   */
  export function autoMovieFilmResponseMatrix(
    optics: Pick<IAutoMovieFilmOptics, "ev100" | "whiteBalance">,
  ): number[] {
    const scale: number = 1 / (1.2 * powBinary64(2, optics.ev100));
    if (optics.whiteBalance === undefined)
      return [scale, 0, 0, 0, scale, 0, 0, 0, scale];

    // Cone responses of the two whites.
    const source: number[] = multiplyVector(
      multiply(CAT02, AutoMovieGeometryRec709Xyz.toXyz),
      autoMoviePlanckianWhite(optics.whiteBalance),
    );
    const target: number[] = multiplyVector(CAT02, [
      D65[0] / D65[1],
      1,
      (1 - D65[0] - D65[1]) / D65[1],
    ]);
    const gain: number[] = [
      target[0]! / source[0]!,
      0,
      0,
      0,
      target[1]! / source[1]!,
      0,
      0,
      0,
      target[2]! / source[2]!,
    ];

    // RGB → XYZ → LMS, scale, LMS → XYZ → RGB, then expose.
    const adaptation: number[] = multiply(
      multiply(
        multiply(AutoMovieGeometryRec709Xyz.fromXyz, invert(CAT02)),
        multiply(gain, CAT02),
      ),
      AutoMovieGeometryRec709Xyz.toXyz,
    );
    return adaptation.map((value: number): number => value * scale);
  }

  /** The least and the greatest temperature of {@link autoMoviePlanckianWhite}, kelvin. */
  export const PLANCKIAN_RANGE: readonly [number, number] = [1667, 25000];

  /**
   * The colour of a black body at `temperature` kelvin, as linear Rec. 709 RGB with
   * luminance Y = 1: the light colour a tungsten lamp, a candle or daylight of
   * that temperature casts, and the white that
   * `IAutoMovieFilmOptics.whiteBalance` adapts away.
   *
   * The chromaticity is the cubic approximation of the Planckian locus by Kim
   * et al. (2002), whose coefficients cover 1667 K to 25000 K; the result is
   * mapped from XYZ by {@link AutoMovieGeometryRec709Xyz}. Saturated low
   * temperatures leave the Rec. 709 gamut slightly, so a channel may be a
   * little below zero; it is returned as computed, because clamping it would
   * change the white the balance adapts.
   *
   * A temperature outside {@link PLANCKIAN_RANGE}, the approximation's own, takes the
   * nearest bound; who draws with it tells so.
   */
  export function autoMoviePlanckianWhite(
    temperature: number,
  ): [number, number, number] {
    const kelvin: number = Math.min(
      PLANCKIAN_RANGE[1],
      Math.max(PLANCKIAN_RANGE[0], temperature),
    );

    // x from 1/T, in two pieces split at 4000 K.
    const t1: number = 1e3 / kelvin;
    const t2: number = t1 * t1;
    const t3: number = t2 * t1;
    const x: number =
      kelvin <= 4000
        ? -0.2661239 * t3 - 0.2343589 * t2 + 0.8776956 * t1 + 0.17991
        : -3.0258469 * t3 + 2.1070379 * t2 + 0.2226347 * t1 + 0.24039;

    // y from x, in three pieces split at 2222 K and 4000 K.
    const x2: number = x * x;
    const x3: number = x2 * x;
    const y: number =
      kelvin <= 2222
        ? -1.1063814 * x3 - 1.3481102 * x2 + 2.18555832 * x - 0.20219683
        : kelvin <= 4000
          ? -0.9549476 * x3 - 1.37418593 * x2 + 2.09137015 * x - 0.16748867
          : 3.081758 * x3 - 5.8733867 * x2 + 3.75112997 * x - 0.37001483;

    // XYZ at unit luminance, then linear Rec. 709.
    const xyz: [number, number, number] = [x / y, 1, (1 - x - y) / y];
    return [
      AutoMovieGeometryRec709Xyz.fromXyz[0]! * xyz[0] + AutoMovieGeometryRec709Xyz.fromXyz[1]! * xyz[1] + AutoMovieGeometryRec709Xyz.fromXyz[2]! * xyz[2],
      AutoMovieGeometryRec709Xyz.fromXyz[3]! * xyz[0] + AutoMovieGeometryRec709Xyz.fromXyz[4]! * xyz[1] + AutoMovieGeometryRec709Xyz.fromXyz[5]! * xyz[2],
      AutoMovieGeometryRec709Xyz.fromXyz[6]! * xyz[0] + AutoMovieGeometryRec709Xyz.fromXyz[7]! * xyz[1] + AutoMovieGeometryRec709Xyz.fromXyz[8]! * xyz[2],
    ];
  }

  /**
   * Plan the sub-frame samples a directly rendered frame averages with equal
   * weight: when each is placed and where on the aperture its eye sits.
   *
   * For `N = optics.samples`, sample `k = 0 … N − 1` takes:
   *
   * - Its second: with a shutter, `t − T × (N − k − 0.5) / N`, the midpoints of
   *   `N` equal strata of the trailing interval `[t − T, t]` with `T = angle /
   *   360 / fps`, in ascending time, so the frame's last placement, its marks
   *   and its pose sidecar all describe second `t`; without a shutter, `t`;
   * - Its eye: with a lens, point `j` of the Hammersley set `(j / N, Φ₂(j))`,
   *   `Φ₂` the base-2 radical inverse, mapped to the unit disk by the
   *   concentric map of Shirley and Chiu (1997, "A low distortion map between
   *   disk and square", Journal of Graphics Tools) and scaled to the aperture
   *   radius. Alone, `j = k`. With a shutter too, `j = (a × k + ⌊N / 2⌋) mod
   *   N`, with `a` the integer nearest `N × 0.618…` that is coprime to `N`: a
   *   fixed permutation other than the identity, so a sample's time and its
   *   lens position are not correlated (Cook, Porter and Carpenter 1984,
   *   "Distributed ray tracing", SIGGRAPH).
   *
   * The aperture diameter is the full-frame equivalent focal length of the
   * camera's field of view, `12 mm / tan(fovY / 2)`, divided by the f-number,
   * so the blur matches the picture's geometry rather than an authored focal
   * length. Every value depends only on `t`, `fps`, the optics and `fovY`,
   * never on an earlier frame.
   *
   * @param props The frame's second, the frame rate, the optics and the field
   *   of view.
   * @returns `samples` samples in drawing order.
   * @throws Error when the optics has no `samples`, or `fps` or `fovY` is out
   *   of range.
   */
  export function planAutoMovieFilmSamples(
    props: IAutoMoviePlanFilmSamples.IProps,
  ): IAutoMoviePlanFilmSamples.ISample[] {
    const count: number | undefined = props.optics.samples;
    if (count === undefined)
      throw new Error("planAutoMovieFilmSamples: the optics set no samples.");
    if (props.fps <= 0)
      throw new Error("planAutoMovieFilmSamples: fps must be above zero.");
    if (props.fovY <= 0 || props.fovY >= 180)
      throw new Error("planAutoMovieFilmSamples: fovY must be within (0, 180).");

    const interval: number =
      props.optics.shutter === undefined
        ? 0
        : props.optics.shutter.angle / 360 / props.fps;
    const lens: IAutoMovieFilmOptics.ILens | undefined = props.optics.lens;
    const radius: number =
      lens === undefined
        ? 0
        : GATE_HEIGHT /
          2 /
          Math.tan((props.fovY * Math.PI) / 360) /
          lens.fNumber /
          2;
    const stride: number = coprimeNear(count, count * GOLDEN);
    return Array.from(
      { length: count },
      (_: unknown, k: number): IAutoMoviePlanFilmSamples.ISample => {
        const seconds: number =
          props.optics.shutter === undefined
            ? props.seconds
            : props.seconds - (interval * (count - k - 0.5)) / count;
        if (lens === undefined) return { seconds, point: null, eye: null };
        const point: number =
          props.optics.shutter === undefined
            ? k
            : (stride * k + Math.floor(count / 2)) % count;
        const [x, y]: [number, number] = concentricDisk(
          point / count,
          radicalInverse(point),
        );
        return { seconds, point, eye: { x: x * radius, y: y * radius } };
      },
    );
  }

  /**
   * The CPU reference of a film's camera response for one pixel whose glare is
   * already summed in: the encoded and graded value the final pass writes
   * before quantization.
   *
   * Steps, in the final pass's order without its spatial glare step:
   *
   * 1. Exposure and white balance by
   *    {@link AutoMovieFilmResponse.autoMovieFilmResponseMatrix};
   * 2. The tone curve, three.js's own shader function at unit exposure, since
   *    step
   *    1 already carries the exposure: `"none"` passes the value on,
   *    `"acesFilmic"` is `ACESFilmicToneMapping`, `saturate(Out ·
   *    RRTAndODTFit(In · c / 0.6))`, `"agx"` is `AgXToneMapping`, the AgX log
   *    sigmoid in Rec. 2020 primaries, and `"neutral"` is `NeutralToneMapping`,
   *    Khronos PBR Neutral, which keeps the hue of its input;
   * 3. Clamping to [0, 1], since the 8-bit output stores nothing outside it and
   *    the encoding is undefined below zero;
   * 4. The sRGB output encoding of IEC 61966-2-1: `12.92 c` up to 0.0031308,
   *    else
   *    `1.055 c^(1/2.4) − 0.055`;
   * 5. With a `look`, its tables on the encoded value, or, for a look indexed by
   *    stops, its tables on the light of step 1 in place of steps 2 to 4;
   * 6. With a `grade`, the ASC CDL v1.2 operators: `clamp(c × slope + offset,
   *    0,
   *    1)^power` per channel, then `luma + saturation × (c − luma)` with Rec.
   *    709 luma weights (0.2126, 0.7152, 0.0722).
   *
   * The result is not clamped after the grade; the canvas clamps it when it
   * quantizes. The dither of `optics` belongs to a pixel's place in the picture
   * and is not in it. `color` is linear Rec. 709 scene light in nits, red, green and
   * blue. The caller admits `optics` first.
   */
  export function respondAutoMovieFilmColor(
    props: IRespondAutoMovieFilmColorProps,
  ): [number, number, number] {
    const m: number[] = autoMovieFilmResponseMatrix(props.optics);
    const [r, g, b]: readonly [number, number, number] = props.color;
    let c: [number, number, number] = [
      m[0]! * r + m[1]! * g + m[2]! * b,
      m[3]! * r + m[4]! * g + m[5]! * b,
      m[6]! * r + m[7]! * g + m[8]! * b,
    ];
    const look: IAutoMovieFilmLook | undefined = props.optics.look;
    if (look === undefined || look.input === "picture") {
      c = toneCurve(props.optics.toneMapping, c);
      c = [
        encode(AutoMovieGeometryMath.clampUnitInterval(c[0])),
        encode(AutoMovieGeometryMath.clampUnitInterval(c[1])),
        encode(AutoMovieGeometryMath.clampUnitInterval(c[2])),
      ];
    }
    if (look !== undefined) c = applyFilmLook(look, c);
    const grade: IAutoMovieFilmOptics.IGrade | undefined = props.optics.grade;
    if (grade === undefined) return c;
    const graded: number[] = c.map((value: number, k: number): number =>
      powBinary64(
        AutoMovieGeometryMath.clampUnitInterval(
          value * channel(grade.slope, k) + channel(grade.offset, k),
        ),
        channel(grade.power, k),
      ),
    );
    const luma: number =
      0.2126 * graded[0]! + 0.7152 * graded[1]! + 0.0722 * graded[2]!;
    return [
      luma + grade.saturation * (graded[0]! - luma),
      luma + grade.saturation * (graded[1]! - luma),
      luma + grade.saturation * (graded[2]! - luma),
    ];
  }

  /** The `props` argument of `respondAutoMovieFilmColor`. */
  export interface IRespondAutoMovieFilmColorProps {
    /** Linear scene value, nits per channel. */
    color: readonly [number, number, number];

    /** The film's optics at the drawn second. */
    optics: IAutoMovieFilmOptics;
  }

  /*
   * CIE CAT02 cone-response matrix (CIE 159:2004), row-major, from XYZ to the
   * sharpened LMS space the von Kries adaptation scales.
   */
  const CAT02: readonly number[] = [
    0.7328, 0.4296, -0.1624, -0.7036, 1.6975, 0.0061, 0.003, 0.0136, 0.9834,
  ];

  /*
   * The D65 working white's chromaticity, (0.3127, 0.3290), as IEC 61966-2-1
   * defines it for the Rec. 709 space.
   */
  const D65: readonly [number, number] = [0.3127, 0.329];

  /*
   * The row-major product `a · b` of two 3 × 3 matrices.
   */
  function multiply(a: readonly number[], b: readonly number[]): number[] {
    const out: number[] = new Array<number>(9).fill(0);
    for (let row: number = 0; row < 3; ++row)
      for (let column: number = 0; column < 3; ++column)
        for (let k: number = 0; k < 3; ++k)
          out[row * 3 + column]! += a[row * 3 + k]! * b[k * 3 + column]!;
    return out;
  }

  /*
   * The product of a row-major 3 × 3 matrix and a column vector.
   */
  function multiplyVector(
    m: readonly number[],
    v: readonly number[],
  ): number[] {
    return [0, 1, 2].map(
      (row: number): number =>
        m[row * 3]! * v[0]! + m[row * 3 + 1]! * v[1]! + m[row * 3 + 2]! * v[2]!,
    );
  }

  /*
   * The inverse of a row-major 3 × 3 matrix by its adjugate, for the invertible
   * CAT02 matrix.
   */
  function invert(m: readonly number[]): number[] {
    const a: number = m[0]!;
    const b: number = m[1]!;
    const c: number = m[2]!;
    const d: number = m[3]!;
    const e: number = m[4]!;
    const f: number = m[5]!;
    const g: number = m[6]!;
    const h: number = m[7]!;
    const i: number = m[8]!;
    const cofactor: number[] = [
      e * i - f * h,
      c * h - b * i,
      b * f - c * e,
      f * g - d * i,
      a * i - c * g,
      c * d - a * f,
      d * h - e * g,
      b * g - a * h,
      a * e - b * d,
    ];
    const determinant: number =
      a * cofactor[0]! + b * cofactor[3]! + c * cofactor[6]!;
    return cofactor.map((value: number): number => value / determinant);
  }

  /*
   * Height of the full-frame 36 × 24 mm gate, in metres.
   */
  const GATE_HEIGHT: number = 0.024;

  /*
   * The golden ratio's conjugate, `(√5 − 1) / 2`.
   */
  const GOLDEN: number = (Math.sqrt(5) - 1) / 2;

  /*
   * The base-2 radical inverse of a non-negative integer: its binary digits
   * mirrored about the binary point.
   */
  function radicalInverse(index: number): number {
    let value: number = 0;
    let weight: number = 0.5;
    for (let rest: number = index; rest > 0; rest = Math.floor(rest / 2)) {
      value += (rest % 2) * weight;
      weight /= 2;
    }
    return value;
  }

  /*
   * Shirley and Chiu's concentric map of the unit square onto the unit disk,
   * which keeps strata adjacent and areas proportional.
   */
  function concentricDisk(u: number, v: number): [number, number] {
    const a: number = 2 * u - 1;
    const b: number = 2 * v - 1;
    if (a === 0 && b === 0) return [0, 0];
    const [r, phi]: [number, number] =
      Math.abs(a) > Math.abs(b)
        ? [a, (Math.PI / 4) * (b / a)]
        : [b, Math.PI / 2 - (Math.PI / 4) * (a / b)];
    return [r * Math.cos(phi), r * Math.sin(phi)];
  }

  /*
   * The integer nearest `target` within `[1, count]` that is coprime to
   * `count`, the lower one on a tie, so `k → a × k mod count` is a permutation.
   */
  function coprimeNear(count: number, target: number): number {
    const centre: number = Math.min(count, Math.max(1, Math.round(target)));
    for (let offset: number = 0;; ++offset)
      for (const candidate of [centre - offset, centre + offset])
        if (candidate >= 1 && candidate <= count && gcd(candidate, count) === 1)
          return candidate;
  }

  /*
   * The greatest common divisor of two positive integers.
   */
  function gcd(a: number, b: number): number {
    return b === 0 ? a : gcd(b, a % b);
  }

  /*
   * The formulas below transcribe three.js r187
   * `src/renderers/shaders/ShaderChunk/tonemapping_pars_fragment.glsl.js`
   * (MIT), the chunk both the compiled-scene pass and the film's final pass
   * compile, at `toneMappingExposure` 1. Its GLSL `mat3` constants are
   * column-major; each is written here transposed, row by row, for `transform`.
   * A change of the pinned three.js version must re-transcribe them, or the CPU
   * reference and the GPU picture part.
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
    return map(
      transform(ACES_OUTPUT, fitted),
      AutoMovieGeometryMath.clampUnitInterval,
    );
  }

  /*
   * `AgXToneMapping`, three.js's port of Filament's AgX, which follows
   * Blender's in Rec. 2020 primaries: inset, log2 encoding over [AGX_MIN_EV,
   * AGX_MAX_EV], the sixth-order fit of the default contrast sigmoid, outset,
   * the 2.2 power back to linear and a clamp as its gamut mapping.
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
      : 1.055 * powBinary64(value, 1 / 2.4) - 0.055;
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
    1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327,
    -0.07276, 1.07602,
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
    0.856627153315983, 0.0951212405381588, 0.0482516061458583,
    0.137318972929847, 0.761241990602591, 0.101439036467562, 0.11189821299995,
    0.0767994186031903, 0.811302368396859,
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
}
