import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEngineMotionFlightClimb } from "./IAutoMovieEngineMotionFlightClimb";
import type { IAutoMovieEngineMotionFlightFlare } from "./IAutoMovieEngineMotionFlightFlare";
import type { IAutoMovieEngineMotionFlightLoop } from "./IAutoMovieEngineMotionFlightLoop";
import type { IAutoMovieEngineMotionFlightRoll } from "./IAutoMovieEngineMotionFlightRoll";
import type { IAutoMovieEngineMotionFlightTakeoff } from "./IAutoMovieEngineMotionFlightTakeoff";
import type { IAutoMovieEngineMotionFlightTurn } from "./IAutoMovieEngineMotionFlightTurn";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/** A winged flight in three dimensions, banked into its turns. */
export namespace AutoMovieEngineMotionFlight {
  /** One manoeuvre of a flight. */
  export type ILeg =
    | IAutoMovieEngineMotionFlightClimb
    | IAutoMovieEngineMotionFlightTurn
    | IAutoMovieEngineMotionFlightLoop
    | IAutoMovieEngineMotionFlightRoll
    | IAutoMovieEngineMotionFlightTakeoff
    | IAutoMovieEngineMotionFlightFlare;

  /** Where a flight starts. */
  export interface IStart {
    /** The aircraft's reference point, world metres. */
    position: IAutoMovieVector3;

    /** Degrees about +Y from +Z toward +X. */
    heading: number;

    /** The flight path's angle above level, degrees. */
    climb: number;

    /** The speed, metres per second, not negative. */
    speed: number;

    /** The film second it begins. */
    seconds: number;
  }

  /** A flight of legs. */
  export interface IProps {
    /** Where it starts. */
    start: IStart;

    /** The manoeuvres in order, at least one. */
    legs: readonly ILeg[];

    /** The greatest acceleration along the path, metres per second squared. */
    acceleration: number;

    /** The greatest braking, metres per second squared, positive. */
    deceleration: number;

    /** The greatest bank, degrees; unlimited when absent. */
    bank?: number;

    /** The greatest roll speed, degrees per second; unlimited when absent. */
    roll?: number;

    /** The greatest load, in weights; unlimited when absent. */
    load?: number;

    /** The nose's angle above the path, degrees; 0 when absent. */
    incidence?: number;
  }

  /** The flight at one second. */
  export interface IState {
    /** The aircraft's frame and rates. */
    frame: IAutoMovieMotionFrameSample;

    /** Metres flown. */
    distance: number;

    /** Metres per second along the path. */
    speed: number;

    /** Degrees, positive toward the left wing. */
    bank: number;

    /** The path's angle above level, degrees. */
    climb: number;

    /** The lift over the weight. */
    load: number;
  }

  /** A planned flight. */
  export interface IPlan extends IAutoMovieEngineMotionPlan {
    /** The path's length, metres. */
    length: number;

    /** Each leg's film-second span, in the legs' order. */
    legs: readonly ILegSpan[];

    /** The flight's full state at a film second. */
    state: (seconds: number) => IState;
  }

  /** One leg's span. */
  export interface ILegSpan {
    /** The film second it begins. */
    from: number;

    /** The film second it ends. */
    to: number;
  }

  /** A flight whose path a planned ground trajectory already gives. */
  export interface IAlong {
    /** The planned trajectory, whose curvature the bank follows. */
    plan: IAutoMovieMotionTrajectory.IPlan;

    /** The greatest bank, degrees; unlimited when absent. */
    bank?: number;
  }

  /** Why a flight is refused. */
  export type RefusalKind =
    | "legs"
    | "speed"
    | "bank"
    | "roll"
    | "load"
    | "sink";

  /**
   * Plans a flight of legs (FAA Airplane Flying Handbook FAA-H-8083-3C,
   * chapters 4, 6, 9 and 10). No permissive source plans one: JSBSim c5858b8
   * is LGPL and simulates forces.
   *
   * @param props The start, the legs and the limits.
   * @returns The flight, or a refusal: `legs` for none; `speed` a leg cannot
   *   reach; `bank`, `roll` or `load` past its limit; `sink` for a touchdown
   *   faster than its flare allows.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieEnginePrepared<IPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionFlight.prepare", [props]);
  }

  /**
   * Banks a body along a planned trajectory by `atan(v² κ / g)` (FAA-H-8083-3C,
   * chapter 3, coordinated turns).
   *
   * @param props The trajectory and the greatest bank.
   * @returns The flight, or a refusal: `bank` past its limit.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function along(
    props: IAlong,
  ): IAutoMovieEnginePrepared<IPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionFlight.along", [props]);
  }
}
