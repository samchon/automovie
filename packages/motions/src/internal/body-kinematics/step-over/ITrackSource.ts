import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

/** Continuous raw postures and their lead clearance observations. */
export interface ITrackSource {
  /** The only foot whose authored goals depend on clearance refinement. */
  readonly lead: AutoMovieHumanSide;

  /** Raw posture at an action second after the constraints observed so far. */
  read: IAutoMovieMotionHumanActionPlan["posture"];

  /** A preparation-local version of the lead shape at this exact second. */
  revision(t: number): number;

  /** Include a newly observed lead constraint before fitting a fresh curve. */
  refine(error: unknown): boolean;

  /** Prepare the lead toe's own clock if a coupled position fit is insufficient. */
  stabilizeToes(side: AutoMovieHumanSide): readonly number[] | undefined;
}
