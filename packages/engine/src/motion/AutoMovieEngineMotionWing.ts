import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/**
 * A pair of wings by time, from the body's size and how it flies.
 *
 * Use it for a bird, a bat, an insect or a dragon, and pose the wing joints
 * from `at`. For where the flyer goes use `AutoMovieEngineMotionFlight`, and
 * for the bank `AutoMovieEngineMotionAttitude.coordinated`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionWing {
  /** A flyer and how it flies. */
  export interface IProps {
    /** The body's mass, kilograms, positive. */
    mass: number;

    /** Tip to tip, metres, positive. */
    span: number;

    /** Both wings' area, square metres, positive. */
    area: number;

    /** How it flies. */
    mode: "flap" | "glide" | "hover" | "flapBound" | "flapGlide" | "soar";

    /** Beats a second, hertz; the size's own frequency when absent. */
    frequency?: number;

    /** Top to bottom of the stroke, degrees, above 0 to 180. */
    amplitude: number;

    /**
     * The share of a period spent flapping, above 0 to 1, read by `flapBound`
     * and `flapGlide`.
     */
    duty: number;

    /** Gravity, metres per second squared; standard when absent. */
    gravity?: number;

    /** The fluid's density, kilograms per cubic metre; air's when absent. */
    density?: number;
  }

  /** The wings at one second; the left mirrors the right. */
  export interface IState {
    /** The shoulder's elevation, degrees, positive up. */
    elevation: number;

    /** The shoulder's sweep, degrees, positive forward. */
    sweep: number;

    /** The chord's pitch, degrees, positive leading edge up. */
    pitch: number;

    /** How folded the wing is, 0 spread to 1 against the body. */
    fold: number;

    /** The body's heave from its mean height, metres. */
    heave: number;
  }

  /** A prepared wing. */
  export interface IPrepared {
    /** Beats a second while flapping, hertz. */
    frequency: number;

    /** Seconds of one whole pattern: a beat, or a flap and its pause. */
    period: number;

    /** The wings at a film second, starting at the top of a downstroke. */
    at: (seconds: number) => IState;

    /** The stroke's cycle count at a film second, turns. */
    turns: (seconds: number) => number;
  }

  /** Why a wing is refused. */
  export type RefusalKind = "size" | "frequency" | "amplitude" | "duty";

  /**
   * Prepares a wing's stroke for one mode of flight.
   *
   * Without `frequency` it beats at Pennycuick's rate for its mass, span and
   * area. A glide or a soar holds the wings still. The intermittent modes flap
   * for `duty` of each period, then fold (`flapBound`) or glide (`flapGlide`).
   *
   * Follows Pennycuick 1990, J. Exp. Biol. 150:171, for the frequency, and
   * Tobalske 2007, J. Exp. Biol. 210:3135, for the intermittent modes.
   *
   * @param props The flyer and its mode.
   * @returns The wing, or a refusal: `size` (axis `mass`, `span` or `area`) not
   *   positive: give one that is; `frequency`, `amplitude` or `duty` (those
   *   axes) out of range: use one in `feasible`.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieEnginePrepared<IPrepared> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionWing.prepare", [props]);
  }
}
