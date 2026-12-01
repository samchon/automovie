import type { IAutoMovieVector3 } from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/**
 * A sailing hull's speed, heel and manoeuvres, and a motorboat's planing
 * attitude and wake.
 *
 * Use it to choose a hull's speed and tilt, then drive it with a `hull`
 * vehicle. For waves under it use `AutoMovieEngineWaterSurface`, and for
 * buoyancy `AutoMovieEngineMotionHydrodynamics`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionSail {
  /** One sail. */
  export interface ISailPlan {
    /** The area, square metres, positive. */
    area: number;

    /** The centre of effort above the waterline, metres, positive. */
    height: number;

    /** The least angle to the wind it draws at, degrees; 25 when absent. */
    luff?: number;
  }

  /** A sailing hull. */
  export interface IHull {
    /** The displaced mass, kilograms, positive. */
    mass: number;

    /** The waterline's length, metres, positive. */
    length: number;

    /** The waterline's beam, metres, positive. */
    beam: number;

    /** The wetted area, square metres, positive. */
    wetted: number;

    /** The metacentric height, metres, positive. */
    metacentre: number;

    /** The keel's area, square metres, positive. */
    keel: number;

    /** The keel's centre below the waterline, metres, positive. */
    depth: number;

    /** The heel it capsizes past, degrees, 0 to 180. */
    vanishing: number;
  }

  /** A hull under sail on one heading. */
  export interface ISail {
    /** The hull. */
    hull: IHull;

    /** The sails, at least one. */
    sails: readonly ISailPlan[];

    /** The true wind, world metres per second, along the way it blows. */
    wind: IAutoMovieVector3;

    /** Degrees about +Y from +Z toward +X. */
    heading: number;

    /** The water's density, kilograms per cubic metre; fresh when absent. */
    density?: number;
  }

  /** A steady state under sail. */
  export interface ISteady {
    /** Metres per second ahead. */
    speed: number;

    /** The slip to leeward, degrees. */
    leeway: number;

    /** Degrees, positive with the left side up. */
    heel: number;

    /** The boom's angle from the centreline, degrees, positive to the left. */
    boom: number;

    /** The apparent wind, world metres per second. */
    apparent: IAutoMovieVector3;

    /** The sail force, newtons, world. */
    force: IAutoMovieVector3;

    /** The side the boom lies on; its change is a tack or a jibe. */
    tack: "port" | "starboard";
  }

  /** A manoeuvre through the wind. */
  export interface ITurn {
    /** The steady state before it, as `steady` gives it. */
    before: ISail;

    /** The heading after it, degrees. */
    heading: number;

    /** The film second the helm goes over. */
    start: number;

    /** The turning speed, degrees per second, positive. */
    rate: number;

    /** Degrees a second squared the turn may start and end with, positive. */
    acceleration: number;
  }

  /** A manoeuvre by time. */
  export interface ITurnPlan {
    /** A bow through the wind is a tack, and a stern a jibe. */
    type: "tack" | "jibe";

    /** The film second the boom crosses. */
    crossing: number;

    /** The film second it ends. */
    to: number;

    /** The steady figures at a film second, with the heading turned through. */
    at: (seconds: number) => ITurnState;
  }

  /** A manoeuvre at one second. */
  export interface ITurnState extends ISteady {
    /** Degrees about +Y from +Z toward +X. */
    heading: number;
  }

  /** A hard-chine hull at speed. */
  export interface IPlane {
    /** The mass, kilograms, positive. */
    mass: number;

    /** The chine beam, metres, positive. */
    beam: number;

    /** The bottom's rise from keel to chine, degrees, 0 to 60. */
    deadrise: number;

    /** The centre of mass ahead of the transom, metres, positive. */
    centre: number;

    /** The speed, metres per second, positive. */
    speed: number;

    /** The water's density, kilograms per cubic metre; fresh when absent. */
    density?: number;
  }

  /** A planing attitude. */
  export interface IPlaning {
    /** The bow's rise from its attitude at rest, degrees. */
    trim: number;

    /** The centre of mass's rise from rest, metres. */
    rise: number;

    /** The wetted keel length, metres. */
    wetted: number;

    /** The resistance, newtons. */
    resistance: number;
  }

  /** A hull's wake pattern behind it in deep water. */
  export interface IWake {
    /** The speed, metres per second, positive. */
    speed: number;

    /** The hull's waterline length, metres, positive. */
    length: number;

    /** The bow wave's height, metres, positive. */
    height: number;
  }

  /** Why a hull is refused. */
  export type RefusalKind =
    | "size"
    | "luff"
    | "capsize"
    | "speed"
    | "porpoise";

  /**
   * Solves the speed, leeway and heel a hull settles at on one heading.
   *
   * Follows hrosailing c5ac757, Apache-2.0, for the polar's conventions, and
   * Larsson and Eliasson, Principles of Yacht Design, chapters 5 to 8, for the
   * forces.
   *
   * @param props The hull, sails, wind and heading.
   * @returns The steady state, or a refusal: `size` (axis `hull` or `sails[i]`)
   *   with a figure not positive: give one that is; `luff` (axis `heading`) too
   *   close to the wind: use one in `feasible`; `capsize` (axis `sails`) past
   *   `vanishing`: reef the sails or bear away.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function steady(
    props: ISail,
  ): IAutoMovieEnginePrepared<ISteady> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionSail.steady", [props]);
  }

  /**
   * Plans a tack or a jibe from one heading to another.
   *
   * The heading runs on `AutoMovieEngineMotionProfile`, and the boom crosses as
   * the wind passes the bow or the stern.
   *
   * Follows hrosailing c5ac757, Apache-2.0, for the polar's conventions.
   *
   * @param props The state before, the heading after and the turn.
   * @returns The manoeuvre, or a refusal: `luff` (axis `heading`) too close to
   *   the wind: use one in `feasible`; `capsize` (axis `rate`) past
   *   `vanishing`: turn slower.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function turn(
    props: ITurn,
  ): IAutoMovieEnginePrepared<ITurnPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionSail.turn", [props]);
  }

  /**
   * Solves the trim, rise and resistance of a hard-chine hull at speed.
   *
   * Follows Savitsky 1964, "Hydrodynamic design of planing hulls", Marine
   * Technology 1:71. No open source under a usable licence was found.
   *
   * @param props The hull and its speed.
   * @returns The attitude, or a refusal: `size` (axis `mass`, `beam`,
   *   `deadrise` or `centre`) out of range: fix it; `speed` (axis `speed`)
   *   outside planing's range: use one in `feasible`; `porpoise` (axis
   *   `centre`) for an unstable trim: move the mass ahead.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function plane(
    props: IPlane,
  ): IAutoMovieEnginePrepared<IPlaning> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionSail.plane", [props]);
  }

  /**
   * Reads the water's height in a hull's wake at one point.
   *
   * The pattern lies within `asin(1 / 3)`, 19.47 degrees, each side of the
   * track at every speed. No refusal.
   *
   * Follows Thomson 1887, "On ship waves", and Lighthill 1978, Waves in Fluids,
   * section 3.10.
   *
   * @param props The hull and its speed.
   * @param point A point in the hull's frame, metres, +Z ahead.
   * @returns The height over still water, metres.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function wake(props: IWake, point: IAutoMovieVector3): number {
    return pendingKernel("AutoMovieEngineMotionSail.wake", [props, point]);
  }
}
