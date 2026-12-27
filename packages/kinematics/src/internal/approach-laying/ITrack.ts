import type { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";
import type { ICurveTerm } from "./ICurveTerm";
import type { IUnitStep } from "./IUnitStep";

/**
 * Numbers that move together through their targets: one coordinate, the three of a place
 * or the four of an attitude.
 */
export interface ITrack {
  /** What moves, for a finding. */
  readonly name: string;

  readonly kind: "scalar" | "place" | "attitude";

  /** The second of its begin. */
  readonly start: number;

  /** Its value at the begin. */
  readonly value: Float64Array;

  /** Its rate at the begin beyond that of the curves which still run. */
  readonly rate: Float64Array;

  /** How far this rate may carry it before it has come back. Absent, the rate runs out on a way that it keeps. */
  readonly room?: number;

  /** Curves that still run below. */
  readonly over: readonly ICurveTerm[];

  readonly targets: readonly ITrack.ITarget[];

  /** How far it may pass a turning point, in its own unit. */
  readonly tolerance: number;
}
export namespace ITrack {
  /** One target. */
  export interface ITarget {
    /** Its number in the request. */
    readonly number: number;

    readonly second: number;
    readonly value: Float64Array;

    /** The rate with which it is passed, or `null` when none is asked. */
    readonly rate: Float64Array | null;

    /** Its time, the own one where the coordinate has one. */
    readonly time: AutoMovieKinematicsApproachLaying.ITime;

    readonly step: IUnitStep;

    /** What it passes on the way to it, in rising order of the seconds. */
    readonly through: readonly ITrack.IThrough[];

    /** Whether the way to it turns so far that its four numbers need a bow. */
    readonly bows: boolean;

    /** Movements of stated size. */
    readonly beside: readonly ICurveTerm[];
  }

  /** One value between two targets. */
  export interface IThrough {
    readonly second: number;
    readonly value: Float64Array;
  }
}
