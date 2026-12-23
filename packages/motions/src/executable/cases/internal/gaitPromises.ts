import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMotionFeatureCase } from "../feature/IMotionFeatureCase";
import type { IMotionFeaturePoint } from "../feature/IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "../feature/IMotionFeaturePromise";
import { actPromises } from "./actPromises";

/** What tells one gait from another: how fast the body goes, and whether both feet leave the floor. */
export namespace gaitPromises {
  /**
   * Metres a second of the paces of `AutoMovieMotionHumanPace`, over the hip height of 0.93 m
   * that its sources are read for.
   */
  export const SPEED = { slow: 0.82, normal: 1.51, fast: 1.72, jog: 2.34, run: 3.44 } as const;

  /** A walk that a case plays: its instants by name, and the way it goes. */
  export interface IWalk {
    /** The events of the walk; those of the first performer when absent. */
    at?: (event: string) => IMotionFeatureCase.Instant;

    /** Its first second; that of the film when absent. */
    start?: IMotionFeatureCase.Instant;

    /** Whose hips are read; the first performer's when absent. */
    subject?: string;

    /** The way it goes, a unit vector of the floor. */
    along: IAutoMovieVector3;
  }

  /**
   * In the middle of the way, past its start and before its stop, the hips go on at a speed
   * within a fifteenth of the stated one, which the next pace does not reach.
   */
  export function cruises(walk: IWalk, metresPerSecond: number, seconds: number): IMotionFeaturePromise {
    const metres: number = metresPerSecond * seconds;
    return { ...stretch(walk, seconds), minimum: metres * 14 / 15, maximum: metres * 16 / 15 };
  }

  /** In the middle of the way the hips go on faster than a speed. */
  export function outruns(walk: IWalk, metresPerSecond: number, seconds: number): IMotionFeaturePromise {
    return { ...stretch(walk, seconds), minimum: metresPerSecond * seconds };
  }

  /** In the middle of the way the hips go on slower than a fifteenth below a speed. */
  export function lags(walk: IWalk, metresPerSecond: number, seconds: number): IMotionFeaturePromise {
    return { ...stretch(walk, seconds), minimum: Tolerance.FILM_SITE, maximum: metresPerSecond * seconds * 14 / 15 };
  }

  /** At every second of two steps a foot is on the floor, as in every walk. */
  export function keepsFloor({ at = (event) => event, subject = "a" }: Omit<IWalk, "along"> = {}): IMotionFeaturePromise {
    return {
      type: "height", subject, bones: FEET, maximum: Tolerance.FILM_SITE,
      during: { type: "between", from: at("footfall2"), to: at("footfall4") },
    };
  }

  /** Shortly before two landings no foot is on the floor, as in every run. */
  export function leavesFloor({ at = (event) => event, subject = "a" }: Omit<IWalk, "along"> = {}): IMotionFeaturePromise {
    return {
      type: "height", subject, bones: FEET, minimum: 0,
      during: {
        type: "at",
        instants: [2, 3].map((n) => ({ type: "share", from: at(`footfall${n}`), to: at(`footfall${n + 1}`), share: 0.9 })),
      },
    };
  }

  /**
   * A point stays off a rectangle of the floor: no point that lies `apart` metres from the
   * next one along its edge comes closer to the walker than reaches the gap between them,
   * so nobody crosses the edge.
   */
  export function goesRound(
    point: IMotionFeaturePoint, middle: IFloor, half: IFloor, apart: number, during: IMotionFeatureCase.Span,
  ): readonly IMotionFeaturePromise[] {
    const columns: number = Math.ceil(2 * half.x / apart), rows: number = Math.ceil(2 * half.z / apart);
    const edge: IFloor[] = [];
    for (let i = 0; i <= columns; ++i)
      for (let k = 0; k <= rows; ++k)
        if (i === 0 || i === columns || k === 0 || k === rows) edge.push({
          x: middle.x + half.x * (2 * i / columns - 1), z: middle.z + half.z * (2 * k / rows - 1),
        });
    return edge.map(({ x, z }) => ({
      type: "apart", a: point, b: actPromises.world(x, 0, z), on: "floor", during, minimum: apart / 2,
    }));
  }

  /** A place on the floor, or half the size of a rectangle on it, metres. */
  export interface IFloor {
    x: number;
    z: number;
  }

  function stretch(
    { at = (event) => event, start = { type: "film", bound: "start" }, subject = "a", along }: IWalk, seconds: number,
  ): IMotionFeaturePromise.ITravel {
    const from: IMotionFeatureCase.IShare = { type: "share", from: start, to: at("arrive"), share: 0.35 };
    return { type: "travel", point: actPromises.joint(subject, "hips"), along, from, to: { type: "after", of: from, seconds } };
  }

  const FEET = ["leftFoot", "leftToes", "rightFoot", "rightToes"] as const;
}
