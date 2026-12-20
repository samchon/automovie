import type { IAutoMovieAffordanceTravelRange } from "@automovie/interface";

/** One articulation on an input chain, with its legal range and inverse. */
export interface IArticulationInputLink {
  id: string;
  range: IAutoMovieAffordanceTravelRange.IResult;
  leader: string | undefined;
  inverse: ((travel: number) => number | null) | undefined;
}
