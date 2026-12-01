import type { IAutoMovieVector3 } from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/** Spring-leg hops: a compliant stance followed by ballistic flight. */
export namespace AutoMovieEngineMotionHop {
  /** A body hopping on one spring leg or on legs that move as one. */
  export interface IProps {
    /** The mass, kilograms, positive. */
    mass: number;

    /** The leg's stiffness, newtons per metre, positive. */
    stiffness: number;

    /** The leg's rest length, hip to ground, metres, positive. */
    leg: number;

    /** The centre of mass's rise above its take-off height, metres, positive. */
    apex: number;

    /** The horizontal distance of each hop, metres, not negative. */
    distance: number;

    /** Hops in the run, at least 1. */
    count: number;

    /** The film second of the first touchdown. */
    start: number;

    /** The foot's first ground point, world metres. */
    origin: IAutoMovieVector3;

    /** The horizontal direction of travel, any nonzero length. */
    direction: IAutoMovieVector3;

    /** The height of the ground at a plan point; level at `origin` absent. */
    ground?: (x: number, z: number) => number;
  }

  /** One hop's stance and flight. */
  export interface IHop {
    /** The touchdown's film second. */
    touchdown: number;

    /** The take-off's film second. */
    takeoff: number;

    /** The flight's highest film second. */
    apex: number;

    /** The foot's ground point in stance, world metres. */
    foot: IAutoMovieVector3;

    /** The leg's greatest shortening, metres. */
    compression: number;

    /** The greatest ground force, newtons. */
    force: number;
  }

  /** A planned run of hops. */
  export interface IPlan extends IAutoMovieEngineMotionPlan {
    /** The hops in time order. */
    hops: readonly IHop[];

    /** The leg's length at a film second, metres; its rest length in flight. */
    leg: (seconds: number) => number;
  }

  /** Why a run is refused. */
  export type RefusalKind = "mass" | "stiffness" | "collapse" | "distance";

  /**
   * Plans a run of spring-mass hops (Blickhan 1989, "The spring-mass model for
   * running and hopping"; towr d6c6787,
   * `towr/include/towr/initialization/gait_generator.h`, BSD-3).
   *
   * @param props The body, its leg, the hop and the ground.
   * @returns The centre of mass by time with its hops, or a refusal: `mass` or
   *   `stiffness` not positive; `collapse` for a leg that shortens to nothing;
   *   `distance` for a hop the stance cannot launch.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieEnginePrepared<IPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionHop.prepare", [props]);
  }
}
