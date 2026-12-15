import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";

/** The prepared interpolation and the admission of its speed coordinate. */
export interface IQuadrupedGaitClockAdmission {
  readonly contains: (speed: number) => boolean;
  readonly sample: (speed: number) => AutoMovieArchetypeQuadrupedGait.ITiming;
  readonly finding: (speed: number) => IAutoMovieArchetypeError;
}
