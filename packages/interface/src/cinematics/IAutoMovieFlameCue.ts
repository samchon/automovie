import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * Fire at a placed prop for one shot, from a glowing end to a blaze.
 *
 * The flame stands at the origin of the emitter affordance's frame, so it
 * follows the prop's placement, object motion and carriage and the joint that
 * carries the emitter, and rises against gravity however the prop is turned. A
 * bed that only glows lies in the frame itself. `film` computes its shape and
 * flicker as closed forms of shot time with no state between samples, seeded by
 * `seed`, so a seek, a split render and a sequential run give the same flame at
 * every time; `render` draws it.
 *
 * With `light`, the named practical light binding stays authoritative: its
 * intensity track carries the flicker, and the flame's luminance and colour
 * follow from that light's on-state intensity and colour. Without it,
 * `emission` gives them.
 *
 * A flame is left out, with a finding, for a duplicate id within the shot, a
 * node that is not staged or an emitter that is not an affordance of its
 * model, a nonpositive size, a `light` that names no binding of the shot or a
 * binding on another node or emitter, a binding two cues name, and an `emission`
 * given together with `light` or missing without it.
 */
export interface IAutoMovieFlameCue {
  /**
   * Id unique within the shot. The mask name starts with `flame:`, the
   * unchanged node path and a slash. Append the cue id after replacing
   * every `%` with `%25`, then every `/` with `%2F`.
   */
  id: string;

  /** Stable id of the placed prop in the shot's scene. */
  node: string;

  /**
   * Id of an affordance on the prop's model whose origin is the flame's
   * base. A glowing bed faces the frame's `+Y`.
   */
  emitter: string;

  /**
   * Nonnegative safe integer seeding the flame's noise.
   *
   * @minimum 0
   * @type int64
   * @maximum 9007199254740991
   */
  seed: number;

  /** What burns, and how large. */
  size: IAutoMovieFlameCue.ISize;

  /**
   * Shot-local half-open interval in seconds the flame burns as a practical
   * light binding's `on`; omitted, it burns for the whole shot.
   */
  on?: IAutoMovieFlameCue.IOnInterval;

  /** Id of the shot's practical light binding this flame motivates. */
  light?: string;

  /**
   * Velocity of the air at the flame in the world, metres per second. It
   * carries the burning gas aside while the gas rises. Only its part across the
   * rise counts, and a glowing bed ignores it. Omitted, still air.
   */
  wind?: IAutoMovieVector3;

  /**
   * Acceleration of gravity in the world, metres per second squared, not zero.
   * The gas rises against it, slower where it is weaker. A glowing bed ignores it.
   * Omitted, standard gravity along -Y.
   */
  gravity?: IAutoMovieVector3;

  /**
   * Luminance of the flame, cd/m², and its linear colour; required
   * exactly when `light` is absent.
   */
  emission?: IAutoMovieFlameCue.IEmission;
}

/** Shot-local burning interval shared by flame cues and their practical light. */
export namespace IAutoMovieFlameCue {
  /** A half-open shot-local interval in seconds. */
  export interface IOnInterval {
    /** First shot-local second, inclusive. */
    readonly start: number;

    /** Last shot-local second, exclusive. */
    readonly end: number;
  }

  /**
   * The `size` of `IAutoMovieFlameCue`.
   *
   * A flame without a height and without heat, or whose heat is too weak to
   * raise a flame over its bed, is a glowing bed.
   */
  export interface ISize {
    /**
     * Radius of the fuel bed in metres, which is the widest radius of a calm
     * flame.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /**
     * Mean height of the flame above its bed in metres. Omitted, it follows
     * from `heatRelease`.
     *
     * @exclusiveMinimum 0
     */
    height?: number;

    /**
     * Rate of heat release in kW. Stated, the fire is turbulent: it burns in
     * tongues, pulses by the width of its bed and sways. Omitted, the flame is
     * calm, such as a candle's.
     *
     * @exclusiveMinimum 0
     */
    heatRelease?: number;
  }

  /** The `emission` of `IAutoMovieFlameCue`. */
  export interface IEmission {
    /**
     * Luminance of a glowing bed, or across the middle of a flame, cd/m².
     *
     * @exclusiveMinimum 0
     */
    luminance: number;

    /** Linear chromaticity; alpha is ignored. */
    color: IAutoMovieColor;
  }
}
