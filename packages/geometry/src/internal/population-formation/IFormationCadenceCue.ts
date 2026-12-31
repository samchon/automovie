import type { IAutoMovieFormationMotionSegment } from "@automovie/interface";

/** The authored start and the part of the cue after all earlier travel. */
export interface IFormationCadenceCue {
  start: number;
  closed: number;
  throughGap: number;
  motion: string | null;
  sample: (t: number) => IAutoMovieFormationMotionSegment;
}
