import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
} from "@automovie/interface";

/**
 * A borne hand that clings to a bearer: the bearer's role, the hand and the
 * bearer's region it holds.
 */
export interface IClingContact {
  role: string;
  hand: AutoMovieHumanSide;
  cling: AutoMovieHumanoidRegion;
}
