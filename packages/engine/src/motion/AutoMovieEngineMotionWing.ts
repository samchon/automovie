import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";

import { AutoMovieEngineAir } from "../physics/AutoMovieEngineAir";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { refuseKernel } from "./internal/refuseKernel";

/**
 * A mirrored pair of wing poses by local seconds.
 *
 * Compose the poses with a separately authored body flight and attitude.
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

    /** Beats per second, positive. Defaults to the cruising-bird estimate. */
    frequency?: number;

    /** Peak-to-peak angle in degrees, in (0, 180]. */
    amplitude: number;

    /**
     * The share of an intermittent period spent flapping, in (0, 1].
     */
    duty: number;

    /** Positive gravity in m/s². Defaults to 9.80665. */
    gravity?: number;

    /** Positive fluid density in kg/m³. Defaults to 1.225. */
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
    /** Beats per second while flapping, or 0 for a held glide. */
    frequency: number;

    /** Seconds per beat and its optional pause, or Infinity for a held glide. */
    period: number;

    /** Starts at the positive stroke extreme at `t = 0` and holds it for `t < 0`. */
    at: (t: number) => IState;

    /** Completed and fractional beats since zero, held during pauses. */
    turns: (t: number) => number;
  }

  /** Why a wing is refused. */
  export type RefusalKind =
    | "size"
    | "frequency"
    | "amplitude"
    | "duty"
    | "mode";

  /**
   * Prepares a harmonic stroke or an extended glide.
   *
   * `flap` and `flapGlide` stroke in elevation. `hover` strokes horizontally
   * in sweep. `flapGlide` holds the pose at the stroke reversal during its
   * pause. Pitch, fold and heave stay at zero in these kinematic poses.
   *
   * Frequency uses Pennycuick 1990 (doi:10.1242/jeb.150.1.171) when omitted.
   * The sinusoid follows Berman and Wang's harmonic limit as presented in
   * Nabawy and Crowther 2014 (PMC3973364, eq. 2.1). The extended pause follows
   * Tobalske 2007 (doi:10.1242/jeb.000273).
   *
   * `size` refuses nonpositive mass, span or area. For a computed frequency,
   * `frequency` also refuses nonpositive gravity or density. `duty` is
   * checked for `flapGlide`. `amplitude` and `frequency` are unused in `glide`.
   *
   * @todo `flapBound` needs fold transition timing. `soar` needs a lift and path model.
   */
  export function prepare(
    props: IProps,
  ):
    | IAutoMovieMotionPreparationSuccess<IPrepared>
    | IAutoMovieEngineRefusal<RefusalKind> {
    if (props.mass <= 0) return positive("size", "mass", props.mass);
    if (props.span <= 0) return positive("size", "span", props.span);
    if (props.area <= 0) return positive("size", "area", props.area);

    const mode: IProps["mode"] = props.mode;
    if (mode === "flapBound" || mode === "soar")
      return refuseKernel(
        "mode",
        "mode",
        0,
        mode === "flapBound"
          ? "Author the fold transitions separately."
          : "Author a soaring path and use the glide pose for held wings.",
      );

    const neutral: IState = {
      elevation: 0,
      sweep: 0,
      pitch: 0,
      fold: 0,
      heave: 0,
    };
    if (mode === "glide")
      return {
        success: true,
        value: {
          frequency: 0,
          period: Infinity,
          at: (): IState => ({ ...neutral }),
          turns: (): number => 0,
        },
      };

    const { amplitude }: IProps = props;
    if (amplitude <= 0 || amplitude > 180)
      return refuseKernel(
        "amplitude",
        "amplitude",
        amplitude,
        "Use (0, 180] degrees.",
      );
    const duty: number = mode === "flapGlide" ? props.duty : 1;
    if (duty <= 0 || duty > 1)
      return refuseKernel("duty", "duty", duty, "Use a share in (0, 1].");

    let frequency: number;
    if (props.frequency !== undefined) {
      if (props.frequency <= 0)
        return positive("frequency", "frequency", props.frequency);
      frequency = props.frequency;
    } else {
      const gravity: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;
      const density: number = props.density ?? AutoMovieEngineAir.DENSITY;
      if (gravity <= 0) return positive("frequency", "gravity", gravity);
      if (density <= 0) return positive("frequency", "density", density);
      frequency =
        (1.08 * Math.cbrt(props.mass / density) * Math.sqrt(gravity)) /
        (props.span * props.area ** 0.25);
    }

    const beat: number = 1 / frequency;
    const period: number = beat / duty;
    const halfStroke: number = amplitude / 2;
    const radiansPerTurn: number = 2 * Math.PI;
    const pose: (angle: number) => IState =
      mode === "hover"
        ? (sweep: number): IState => ({ ...neutral, sweep })
        : (elevation: number): IState => ({ ...neutral, elevation });
    const turns: (t: number) => number =
      duty === 1
        ? (t: number): number => Math.max(0, t) * frequency
        : (t: number): number => {
            const time: number = Math.max(0, t);
            const complete: number = Math.floor(time / period);
            const within: number = time - complete * period;
            return complete + Math.min(1, within * frequency);
          };
    return {
      success: true,
      value: {
        frequency,
        period,
        turns,
        at: (t: number): IState => {
          const count: number = turns(t);
          const u: number = count - Math.floor(count);
          return pose(halfStroke * Math.cos(radiansPerTurn * u));
        },
      },
    };
  }

  /** Reports a quantity whose lower endpoint is open. */
  function positive(
    type: "size" | "frequency",
    axis: string,
    value: number,
  ): IAutoMovieEngineRefusal<"size" | "frequency"> {
    return refuseKernel(type, axis, value, "Give a positive value.");
  }
}
