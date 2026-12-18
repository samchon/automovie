import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

/** A declaration with every repeat written out. */
export interface IModelRepetition {
  /** The declaration with its parts, connections, joints, sites and mass. */
  readonly declaration: IAutoMovieModelDeclaration;

  /** The places of the copies, for their anchors only. */
  readonly frames: readonly IAutoMovieModelSite[];
}
