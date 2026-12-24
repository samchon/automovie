import type { IAutoMovieResolvedContact } from "@automovie/interface";

/** One contact between a body of a system and another one, or the world. */
export interface IForceContact {
  readonly contact: IAutoMovieResolvedContact;

  /** Whether it can also pass a moment by itself. Corners pass one by their forces alone. */
  readonly turns: boolean;

  /**
   * The links on which its force acts: with the factor 1 where it is the stated one, and
   * with -1 on the other side where that is a body of the system too.
   */
  readonly sides: readonly { readonly member: number; readonly link: number; readonly factor: 1 | -1 }[];
}
