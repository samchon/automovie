import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/** A wing pair's stroke by time, from the body's size and flight mode. */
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

    /** Top to bottom of the stroke, degrees; the mode's own when absent. */
    amplitude?: number;

    /** The share of a period spent flapping, for the intermittent modes. */
    duty?: number;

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
   * Prepares a wing's stroke (Pennycuick 1990, J. Exp. Biol. 150:171, for the
   * frequency; Tobalske 2007, J. Exp. Biol. 210:3135, for the intermittent
   * modes).
   *
   * @param props The flyer and its mode.
   * @returns The wing, or a refusal: `size` for a figure not positive;
   *   `frequency`, `amplitude` or `duty` out of range.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieEnginePrepared<IPrepared> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionWing.prepare", [props]);
  }
}
