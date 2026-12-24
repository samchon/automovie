import type { IAutoMovieRigSolid } from "@automovie/interface";

/** Solids of one link of a body, in the link's axes. */
export interface ISetLink {
  readonly body: number;
  readonly link: number;
  readonly solids: readonly IAutoMovieRigSolid[];
}
