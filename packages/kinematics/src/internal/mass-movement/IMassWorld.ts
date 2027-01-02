import type { IAutoMovieVector3, IAutoMovieWorkObserver } from "@automovie/interface";

import type { IBoundedSupportSolver } from "./IBoundedSupportSolver";
import type { ILevelFrame } from "./ILevelFrame";

/** The frame and precision for a group's movement. */
export interface IMassWorld {
  /** Private level frame whose conversions have no external reader. */
  readonly ownedFrame?: ILevelFrame;

  /** The pressure law needs closer samples than the mass record can distinguish. */
  readonly unresolvedPressure?: (second: number) => void;

  /** A swing reaches a nonsmooth or undefined part of its carrying arc. */
  readonly unresolvedArc?: (second: number) => void;

  /** Report a pressure fit whose own change of height invalidated its lift. */
  readonly unresolvedLift?: (second: number) => void;

  /** Report a swing whose knots cannot be distinguished on this clock. */
  readonly unresolvedSwing?: (
    begin: number,
    end: number,
    interval: number,
  ) => void;

  /** Report an applied moment that cannot be recorded to the requested precision. */
  readonly unresolvedMoment?: (
    begin: number,
    end: number,
    parts: number,
    lift: number,
    error: number,
  ) => void;

  /** Directional programs shared by the outlines in this movement. */
  readonly search?: IBoundedSupportSolver["search"];

  /** Observer of the work of this movement alone, charged before each part of it. No answer depends on it. */
  readonly work?: IAutoMovieWorkObserver;

  /** Turns the world so that y points against the weight. */
  readonly frame: ILevelFrame;

  /** Free fall in world axes, metres per second squared. */
  readonly gravity: IAutoMovieVector3;

  /** Its size. */
  readonly fall: number;

  /** Greatest error of a place, metres. */
  readonly tolerance: number;

  /** Seconds below which two are one. */
  readonly near: number;

  /** Seconds below which the rounding of two places hides the acceleration between them. */
  readonly fine: number;

  /** Metres below which two places are one. */
  readonly close: number;
}
