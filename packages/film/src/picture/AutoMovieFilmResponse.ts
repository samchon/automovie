import type {
  IAutoMovieCameraIntent,
  IAutoMovieFilmOptics,
  IAutoMovieFilmView,
  IAutoMoviePlanFilmSamples,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PLANCKIAN_RANGE as PLANCKIAN_RANGE_INTERNAL } from "../internal/render/PLANCKIAN_RANGE";
import { filmLensFromView } from "../internal/render/filmLensFromView";
import { filmResponseMatrix } from "../internal/render/filmResponseMatrix";
import { planFilmSamples } from "../internal/render/planFilmSamples";
import { planckianWhite } from "../internal/render/planckianWhite";
import { prepareFilmSamples } from "../internal/render/prepareFilmSamples";
import { resolveFilmLens } from "../internal/render/resolveFilmLens";
import { respondFilmColor } from "../internal/render/respondFilmColor";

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
    view: Pick<IAutoMovieFilmView, "focus" | "settings"> &
      Partial<Pick<IAutoMovieFilmView, "pupilDiameter">>,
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
    return filmResponseMatrix(optics);
  }

  /** The least and the greatest temperature of {@link autoMoviePlanckianWhite}, kelvin. */
  export const PLANCKIAN_RANGE: readonly [number, number] =
    PLANCKIAN_RANGE_INTERNAL;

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
    return planckianWhite(temperature);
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
   * @throws Error when the optics has no `samples`, `samples` is not an integer
   *   in `[2, 2^32 - 1]`, `fps` is not in `(0, Infinity)`, or `fovY` is not in
   *   `(0, 180)`.
   */
  export function planAutoMovieFilmSamples(
    props: IAutoMoviePlanFilmSamples.IProps,
  ): IAutoMoviePlanFilmSamples.ISample[] {
    return planFilmSamples(props);
  }

  /**
   * Prepare a reusable sub-frame sample planner for fixed `optics`, `fps` and
   * `fovY`, computing the Hammersley permutation, concentric disk eye offsets
   * and shutter offsets once so each output frame only shifts by `seconds`.
   */
  export function prepareAutoMovieFilmSamples(
    props: Omit<IAutoMoviePlanFilmSamples.IProps, "seconds">,
  ): (seconds: number) => IAutoMoviePlanFilmSamples.ISample[] {
    return prepareFilmSamples(props);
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
    return respondFilmColor(props);
  }

  /** The `props` argument of `respondAutoMovieFilmColor`. */
  export interface IRespondAutoMovieFilmColorProps {
    /** Linear scene value, nits per channel. */
    color: readonly [number, number, number];

    /** The film's optics at the drawn second. */
    optics: IAutoMovieFilmOptics;
  }
}
