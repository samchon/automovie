import type { IAutoMovieAngleRange } from "@automovie/interface";

/*
 * An interlock by its holder's place.
 */
export interface ITravelInterlock {
  at: number;
  by: string;
  free: IAutoMovieAngleRange;
}
