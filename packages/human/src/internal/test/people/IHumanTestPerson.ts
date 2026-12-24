import type { IAutoMovieHumanParameters } from "@automovie/interface";

/** One person of the tests: what a body is prepared from, and its mass. */
export interface IHumanTestPerson {
  /** Body mass, kilograms. */
  readonly mass: number;

  /** The Human's parameters, millimetres where a length. */
  readonly params: IAutoMovieHumanParameters;
}
