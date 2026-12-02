import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/**
 * Swimming by pulsed jets, as a jellyfish's bell or a squid's mantle does.
 *
 * Use it for the body's advance and the bell's closing. For a body that
 * undulates use `AutoMovieEngineMotionChain.wave`, and for a hull
 * `AutoMovieEngineMotionHydrodynamics`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionJet {
  /** A jetting body. */
  export interface IProps {
    /** The bell's radius at rest, metres, positive. */
    radius: number;

    /** The bell's depth, metres, positive. */
    depth: number;

    /** Seconds a pulse takes, positive. */
    period: number;

    /** The share of a pulse spent contracting, above 0 and under 1. */
    contraction: number;

    /** The share of a pulse spent refilling, above 0. */
    refill: number;

    /** The share of the bell's radius closed at full contraction, 0 to 1. */
    closing: number;

    /** The jet opening's radius at rest, metres, positive. */
    opening: number;

    /** The body's drag factor, per metre, positive. */
    drag: number;

    /** The body's mass with the water it carries, kilograms, positive. */
    mass: number;

    /** The film second the first contraction begins. */
    start: number;

    /** Pulses in the run, at least 1. */
    count: number;

    /** Where it starts, world metres. */
    origin: IAutoMovieVector3;

    /** The direction it swims, any nonzero length. */
    direction: IAutoMovieVector3;

    /** The water's density, kilograms per cubic metre; fresh when absent. */
    density?: number;
  }

  /** A planned swim. */
  export interface IPlan extends IAutoMovieEngineMotionPlan {
    /** Metres advanced by a settled pulse. */
    stride: number;

    /** The bell's closing at a film second, 0 open to 1 fully contracted. */
    closing: (t: number) => number;

    /** The cycle's count at a film second, turns. */
    turns: (t: number) => number;
  }

  /** Why a swim is refused. */
  export type RefusalKind = "size" | "shares" | "drag";

  /**
   * Plans a run of pulses, each a contraction, a refill and a coast.
   *
   * It claims the body's frame, +Z ahead, and instants `contract<k>`,
   * `refill<k>` and `coast<k>`. The coast is the drag coast of
   * `AutoMovieEngineMotionBallistic.prepareDragCoast`.
   *
   * Follows Alben, Miller and Peng 2013, "Efficient kinematics for
   * jet-propelled swimming", J. Fluid Mech. 733:100.
   *
   * @param props The body, its pulse and the run.
   * @returns The swim, or a refusal: `size` (axis `radius`, `depth`, `opening`,
   *   `period` or `mass`) not positive: give one that is; `shares` (axis
   *   `refill`) whose sum with `contraction` passes 1: shorten one; `drag`
   *   (axis `drag`) not positive: give one that is.
   * @todo Supply a full-cycle propulsion law. Section 2 solves the wake
   * numerically. Section 3 prescribes constant speed during contraction.
   */
  export function prepare(
    props: IProps,
  ):
    | IAutoMovieMotionPreparationSuccess<IPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionJet.prepare", [props]);
  }
}
