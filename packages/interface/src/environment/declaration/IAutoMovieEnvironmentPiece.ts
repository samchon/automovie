import type { IAutoMoviePropSpec } from "../../harness/IAutoMoviePropSpec";
import type { IAutoMovieEnvironmentFreeSpace } from "./IAutoMovieEnvironmentFreeSpace";
import type { IAutoMovieEnvironmentModelSource } from "./IAutoMovieEnvironmentModelSource";
import type { IAutoMovieEnvironmentRelation } from "./IAutoMovieEnvironmentRelation";

/** A piece of furniture, a fixture or a thing on one. */
export interface IAutoMovieEnvironmentPiece {
  /** Id, unique among the pieces and rows it stands with. */
  id: string;

  /** Its model. */
  model: IAutoMovieEnvironmentModelSource;

  /** The one relation that places it. */
  relation: IAutoMovieEnvironmentRelation;

  /** Floor it keeps free on its sides. */
  clear?: readonly IAutoMovieEnvironmentFreeSpace[];

  /**
   * Registers the piece as a prop that motions and checks can name. Absent, it is
   * scenery only.
   */
  prop?: Omit<IAutoMoviePropSpec, "node" | "model">;
}
