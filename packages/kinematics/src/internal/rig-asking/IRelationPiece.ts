import type { IAutoMovieRigSolid } from "@automovie/interface";

/** What one name of a relation stands for: a link with all its solids, or one solid. */
export interface IRelationPiece {
  readonly name: string;
  /** Number of the link that carries it. */
  readonly link: number;
  readonly solids: readonly IAutoMovieRigSolid[];
  /** Metres by which what is drawn stands out of the solids at most, as far as it is stated. */
  readonly drawn: number;
}
