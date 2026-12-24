import type { IAutoMovieSceneEnvironment } from "../scene/IAutoMovieSceneEnvironment";
import type { IAutoMovieFilmLook } from "./IAutoMovieFilmLook";

/**
 * The camera response of a directly rendered film at one second: how the linear
 * scene light the beauty pass draws becomes the delivered picture.
 *
 * A draw scene returns it from `optics` for every second it draws. The draw
 * host renders the beauty pass into a linear half-float target and one final
 * pass then applies, in order, the exposure, the white balance, the glare, the
 * tone curve, the sRGB output encoding, the look and the grade, before the
 * picture is quantized into the 8-bit canvas. A look indexed by light takes the
 * place of the curve and the encoding. Structural passes (depth, normal, mask,
 * outline) ignore it.
 *
 * On the draw path this is the only response: the renderer's own curve and
 * exposure are held at none and one while the beauty pass draws.
 * {@link IAutoMovieSceneEnvironment.exposure} and
 * {@link IAutoMovieSceneEnvironment.toneMapping} keep governing the
 * compiled-scene pass, which has no linear target.
 */
export interface IAutoMovieFilmOptics {
  /**
   * Camera exposure value at ISO 100, finite.
   *
   * Linear scene luminance in nits is multiplied by `1 / (1.2 × 2^ev100)`, the
   * saturation-based mapping of ISO 12232:2019 with its 78 / (100 × 0.65)
   * factor written as 1.2, so a luminance of `1.2 × 2^ev100` nits reaches
   * display white before the curve. One stop more halves the picture.
   */
  ev100: number;

  /**
   * The tone curve applied after exposure, white balance and glare: `"none"`
   * clips linear values above one at the output encoding, and `"acesFilmic"`,
   * `"agx"` and `"neutral"` are three.js's ACES filmic fit, AgX and Khronos PBR
   * Neutral at unit exposure, the curves the compiled-scene pass names the same
   * way (see `AutoMovieToneMapping`).
   */
  toneMapping: IAutoMovieSceneEnvironment["toneMapping"];

  /**
   * The scene white in kelvin, within [1667, 25000]: the colour temperature of
   * the light the camera is balanced for.
   *
   * The Planckian chromaticity of this temperature is adapted to the D65
   * working white by the CAT02 transform, so a neutral surface under a light of
   * this colour renders neutral. Absent applies no adaptation, as a camera
   * balanced for D65 daylight. A value outside the range takes the nearest bound,
   * with a finding on the picture.
   *
   * @minimum 1667
   * @maximum 25000
   */
  whiteBalance?: number;

  /** Veiling glare of the lens around bright sources. Absent spreads no light. */
  glare?: IAutoMovieFilmOptics.IGlare;

  /**
   * A colourist's look, applied to the encoded picture before the grade, or to
   * the light in place of the tone curve. Absent applies none.
   *
   * Return the same object for as long as the look stays: a new one is sent to
   * the graphics card again.
   */
  look?: IAutoMovieFilmLook;

  /**
   * The adopted grade, as American Society of Cinematographers Color Decision
   * List v1.2 values applied to the encoded picture. Absent applies none; the
   * identity grade (slopes one, offsets zero, powers one, saturation one)
   * changes nothing.
   */
  grade?: IAutoMovieFilmOptics.IGrade;

  /**
   * Whether the picture is dithered within one step of its 8-bit output, which
   * hides the bands of a slow gradient. The pattern stays the same in every
   * frame, and a value that is a whole step stays as it is. Absent rounds each
   * value to the nearest step.
   */
  dither?: boolean;

  /**
   * The number of sub-frame samples the beauty pass averages with equal weight,
   * a safe integer of at least 2, required exactly when `shutter` or `lens` is
   * present.
   *
   * Sampling applies to delivery draws and to plain `beauty` captures; every
   * other draw, including the Viewer's, renders one sharp sample at the
   * second.
   *
   * @minimum 2
   * @type int64
   * @maximum 9007199254740991
   */
  samples?: number;

  /**
   * The shutter: motion blur over the trailing interval `[t − T, t]` with `T =
   * angle / 360 / fps`, sampled at the midpoints of `samples` equal strata in
   * ascending time, each placed by the scene's `seek`. Absent draws every
   * sample at `t`.
   */
  shutter?: IAutoMovieFilmOptics.IShutter;

  /**
   * The lens's depth of field. Each sample moves the eye across the aperture
   * disk and shears the frustum so the plane at `focusDistance` projects
   * unchanged. The aperture diameter is the full-frame equivalent focal length
   * of the camera's field of view, `12 mm / tan(fovY / 2)`, divided by
   * `fNumber`. Absent keeps the eye at the camera centre. The film fills it
   * from `AutoMovieFilmResponse.resolveAutoMovieFilmLens`.
   */
  lens?: IAutoMovieFilmOptics.ILens;
}

/** The shutter, lens, glare and grade the optics state. */
export namespace IAutoMovieFilmOptics {
  /** The shutter that blurs motion within a frame. */
  export interface IShutter {
    /**
     * The shutter angle in degrees, within (0, 360]: the share of the frame
     * interval the shutter is open, 180 for half of it.
     *
     * @exclusiveMinimum 0
     * @maximum 360
     */
    angle: number;
  }

  /** The lens stop and the focused distance of one second. */
  export interface ILens {
    /**
     * The f-number, finite and above zero.
     *
     * @exclusiveMinimum 0
     */
    fNumber: number;

    /**
     * The focused depth in metres along the camera's forward axis, finite and
     * above zero.
     *
     * @exclusiveMinimum 0
     */
    focusDistance: number;
  }

  /**
   * How much of each pixel's light the lens spreads around it.
   *
   * The spread is the lens's point-spread function, stated as a sum of
   * Gaussian kernels. The output is `(1 − strength) × input + strength × kernel ∗
   * input` in linear light, which keeps the frame's total energy.
   */
  export interface IGlare {
    /**
     * Fraction of each pixel's energy spread into glare, within [0, 1]. One is
     * a filter that passes no light straight.
     *
     * @minimum 0
     * @maximum 1
     */
    strength: number;

    /**
     * The kernels the spread energy is divided over, narrow ones for the
     * softened edge of a highlight, wide ones for the veil and streaked ones for
     * its rays. Fit them to a measured point-spread function, or choose them for
     * the look. An empty list spreads nothing.
     *
     * The straight blades of a stopped-down iris throw a ray to both sides of
     * each edge. So six blades are three streaks 60 degrees apart, and seven are
     * seven streaks, a seventh of a half turn apart.
     */
    kernels: readonly IAutoMovieFilmOptics.IGlareKernel[];
  }

  /** One Gaussian of a lens's point-spread function, round or drawn out. */
  export interface IGlareKernel {
    /**
     * Standard deviation as a fraction of the frame height, so the spread
     * covers the same part of the picture at every raster.
     *
     * @exclusiveMinimum 0
     */
    readonly deviation: number;

    /**
     * Share of the spread energy, relative to the sum of every kernel's weight.
     *
     * @exclusiveMinimum 0
     */
    readonly weight: number;

    /**
     * Draws the Gaussian out into a streak through the source, of the width that
     * `deviation` states: a ray of a star or the level flare of an anamorphic
     * lens. Round when absent.
     */
    readonly streak?: IAutoMovieFilmOptics.IGlareStreak;
  }

  /** How a glare kernel is drawn out. */
  export interface IGlareStreak {
    /**
     * Standard deviation along the streak as a fraction of the frame height.
     *
     * @exclusiveMinimum 0
     */
    readonly deviation: number;

    /**
     * Turn of the streak in the picture, degrees counterclockwise from level.
     */
    readonly turn: number;
  }

  /**
   * One ASC CDL v1.2 grade, applied per channel to encoded values clamped to
   * [0, 1] as `clamp(in × slope + offset, 0, 1)^power`, then saturation about
   * Rec. 709 luma (0.2126, 0.7152, 0.0722).
   *
   * Channels are red, green and blue in that order.
   */
  export interface IGrade {
    /** Finite per-channel gain. */
    slope: IAutoMovieFilmOptics.IChannels;

    /** Finite per-channel lift, in encoded units. */
    offset: IAutoMovieFilmOptics.IChannels;

    /** Per-channel exponent, finite and above zero. */
    power: IAutoMovieFilmOptics.IChannels;

    /**
     * Finite saturation: zero gives luma grey, one keeps the colour, above one
     * exaggerates it.
     */
    saturation: number;
  }

  /** Per-channel values, named in red, green, blue order. */
  export interface IChannels {
    /** Red channel. */
    r: number;
    /** Green channel. */
    g: number;
    /** Blue channel. */
    b: number;
  }
}
