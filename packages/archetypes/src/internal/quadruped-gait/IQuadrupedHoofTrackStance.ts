import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { IQuadrupedHoofTrackCross } from "./IQuadrupedHoofTrackCross";

/*
 * One hoof's anchored position and orientation through a turn or grounded
 * departure.
 */
/**
 * A committed stance, before it is converted into a world footprint.
 */
export interface IQuadrupedHoofTrackStance {
  /**
   * Fraction of a stride between this hoof's landing and lifting.
   */
  duty: number;
  /** Film second when the hoof lands. */
  touchdown: number;
  /** Film second when the stance releases. */
  release: number;
  /**
   * Body state at touchdown, including its rigid world placement.
   */
  landed: AutoMovieArchetypeTrajectory.IState;
  /**
   * Signed metres the body travels over the entire stance.
   */
  travel: number;

  /**
   * Body placement at release, read when the body heading departs from the
   * travel heading; the hoof is then centred between its neutral points at
   * landing and release.
   */
  lifted?: IAutoMovieTransform;

  /**
   * The body-frame shift of a crossing leg's stance in a two-track figure;
   * absent elsewhere.
   */
  across?: IQuadrupedHoofTrackCross;
}
