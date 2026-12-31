import type { IAutoMovieTransform } from "@automovie/interface";

import type { ICoursePin } from "./ICoursePin";

/** A course of straights and arcs, read by the way along it. */
export interface ICoursePath {
  /** Metres from its start to its end. */
  readonly length: number;

  /** Whether its end is its start. */
  readonly closed: boolean;

  /**
   * Ways, rising from 0 to `length`, between which the path is straight or so little bent
   * that a straight way stands for it.
   */
  readonly ways: readonly number[];

  /** The frame at a way, in the frame of the course. */
  readonly at: (way: number) => IAutoMovieTransform;

  /** Consecutive rigid links driven by the travel of the first rear pin. */
  readonly chain?: {
    /** Length of the initial straight before the first bend. */
    readonly straight: number;

    /** The pins at a travel, one more than there are links. */
    readonly pins: (travel: number, count: number) => readonly ICoursePin[];

    /** Metres by which the pins stray from the track at most between two rows of the travel. */
    readonly stray: (span: number, from: readonly ICoursePin[], to: readonly ICoursePin[]) => number;
  };
}
