import type { IAutoMovieVector3 } from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/** Travel hold to hold by swinging under each, for hands or any grips. */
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
    from: number;

    /** The next hold's film second. */
    to: number;
  }

  /** Why a travel is refused. */
  export type RefusalKind = "holds" | "arm" | "angle" | "reach";

  /**
   * Plans a travel of pendulum swings joined by ballistic flights or overlaps
   * (Bertram, Ruina, Cannon, Chang and Coleman 1999, "A point-mass model of
   * gibbon locomotion", J. Exp. Biol. 202:2609).
   *
   * @param props The holds, the arm, the mode and the first swing.
   * @returns The centre of mass by time with its holds, or a refusal: `holds`
   *   for fewer than two; `arm` not positive; `angle` out of range; `reach`
   *   for a hold the swing before it cannot reach.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieEnginePrepared<IPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionBrachiation.prepare", [props]);
  }
}
