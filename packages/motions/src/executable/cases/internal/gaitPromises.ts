import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMotionFeatureCase } from "../feature/IMotionFeatureCase";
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

  function stretch(
    { at = (event) => event, start = { type: "film", bound: "start" }, subject = "a", along }: IWalk, seconds: number,
  ): IMotionFeaturePromise.ITravel {
    const from: IMotionFeatureCase.IShare = { type: "share", from: start, to: at("arrive"), share: 0.35 };
    return { type: "travel", point: actPromises.joint(subject, "hips"), along, from, to: { type: "after", of: from, seconds } };
  }

  const FEET = ["leftFoot", "leftToes", "rightFoot", "rightToes"] as const;
}
