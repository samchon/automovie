import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

/** Continuous raw postures and their measured swing clearances. */
export interface ITrackSource {
  /** The foot edited by the most recent refinement of this source. */
  changed?: AutoMovieHumanSide;

  /** Raw posture at an action second after the constraints observed so far. */
  read: IAutoMovieMotionHumanActionPlan["posture"];

  /** A preparation-local version of the active swing at this second. */
  revision(t: number): number;

  /** Include a newly observed constraint before fitting a fresh curve. */
  refine(error: unknown): boolean;

  /** Prepare the lead toe's own clock if a coupled position fit is insufficient. */
  stabilizeToes(side: AutoMovieHumanSide): readonly number[] | undefined;
}
