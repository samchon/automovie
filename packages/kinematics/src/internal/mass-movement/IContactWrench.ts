import type { IAutoMovieVector3 } from "@automovie/interface";

/** What the contacts have to give together. */
export interface IContactWrench {
  /** Newtons. */
  readonly force: IAutoMovieVector3;

  /** Newton metres about the centre of mass. */
  readonly moment: IAutoMovieVector3;

  /** From the centre of mass to the nearest point of the line of the force, metres. */
  readonly shift: IAutoMovieVector3;

  /** The part of the moment that turns about that line, newton metres. */
  readonly twist: number;
}
