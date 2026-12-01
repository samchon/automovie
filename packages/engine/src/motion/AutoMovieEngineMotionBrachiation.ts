import type { IAutoMovieVector3 } from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/**
 * Travel hand over hand along holds: a gibbon through branches, a child on
 * monkey bars or a climber on a rope.
 *
 * Use it for the body's path and the seconds each hold is taken. Bring the
 * hands to the holds with the arm's own reach. For one swing without a change
 * of hold use a `pendulum` profile of `AutoMovieEngineMotionProfile`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionBrachiation {
  /** A travel along holds. */
  export interface IProps {
    /** The holds in order, world metres, at least two. */
    holds: readonly IAutoMovieVector3[];

    /** From a hold to the centre of mass hanging under it, metres, positive. */
    arm: number;

    /**
     * `ricochetal` flies between holds, and `continuous` keeps one hold until
     * the next is taken.
     */
    mode: "ricochetal" | "continuous";

    /** The film second the first swing begins. */
    start: number;

    /** The first swing's release angle from hanging, degrees, 0 to 90. */
    angle: number;
  }

  /** One hold's span. */
  export interface IHold {
    /** The hold's index. */
    hold: number;

    /** The film second it is taken. */
    taken: number;

    /** The film second it is let go. */
    released: number;
  }

  /** A planned travel. */
  export interface IPlan extends IAutoMovieEngineMotionPlan {
    /** The holds' spans, by the second each is taken. */
    holds: readonly IHold[];

    /** The flights' seconds; empty for a continuous travel. */
    flights: readonly IFlight[];
  }

  /** One flight between two holds. */
  export interface IFlight {
    /** The release's film second. */
    start: number;

    /** The next hold's film second. */
    end: number;
  }

  /** Why a travel is refused. */
  export type RefusalKind = "holds" | "arm" | "angle" | "reach";

  /**
   * Plans the swings under each hold and the flights or overlaps between them.
   *
   * It claims the centre of mass by time, and instants `grasp<k>` and
   * `release<k>`. A flight is the free fall of
   * `AutoMovieEngineMotionBallistic`.
   *
   * Follows Bertram, Ruina, Cannon, Chang and Coleman 1999, "A point-mass model
   * of gibbon locomotion", J. Exp. Biol. 202:2609.
   *
   * @param props The holds, the arm, the mode and the first swing.
   * @returns The travel, or a refusal: `holds` (axis `holds`) for fewer than
   *   two: give more; `arm` (axis `arm`) not positive: give one that is;
   *   `angle` (axis `angle`) out of range: use one in `feasible`; `reach` (axis
   *   `holds[i]`) for a hold too far: move it into `feasible`, or use
   *   `ricochetal`.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieEnginePrepared<IPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionBrachiation.prepare", [props]);
  }
}
