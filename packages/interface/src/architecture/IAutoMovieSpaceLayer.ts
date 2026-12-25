import type { IAutoMovieBuiltBoundary } from "./IAutoMovieBuiltBoundary";
import type { IAutoMovieBuiltConnector } from "./IAutoMovieBuiltConnector";
import type { IAutoMovieBuiltElement } from "./IAutoMovieBuiltElement";
import type { IAutoMovieBuiltOpening } from "./IAutoMovieBuiltOpening";
import type { IAutoMovieBuiltSpace } from "./IAutoMovieBuiltSpace";

/**
 * What the spaces of a place are, over the things that stand in it.
 *
 * An environment may have any number of layers and may have none: a wood needs no
 * spaces. A layer names regions, what separates them, what is cut through that and
 * which ways join them, for a house as for a ship, a train or a cave. It holds no
 * shape, no frame and no motion of its own. Its {@link elements} are placements of the
 * scene, a leaf moves by the joints of the placement that fills its opening, and the
 * route graph of the environment holds how a way runs.
 *
 * The scene id of a member is `${layer.id}/${member.id}`.
 */
export interface IAutoMovieSpaceLayer {
  /** Non-blank identity, with which the scene ids of its members begin. */
  id: string;

  /** Named sets of spaces, such as the flats of a block or the cars of a train. */
  units: IAutoMovieSpaceLayer.IUnit[];

  /** Named regions, each inside at most one other. */
  spaces: IAutoMovieBuiltSpace[];

  /** Physical or logical separations between spaces. */
  boundaries: IAutoMovieBuiltBoundary[];

  /** What is cut through boundaries. */
  openings: IAutoMovieBuiltOpening[];

  /** Ways between spaces, such as stairs, lifts, ramps and bridges. */
  connectors: IAutoMovieBuiltConnector[];

  /** Placements of the scene that belong to the layer. */
  elements: IAutoMovieBuiltElement[];
}
export namespace IAutoMovieSpaceLayer {
  /** A named set of spaces that are owned or read together. */
  export interface IUnit {
    /** Identity within the layer. */
    id: string;

    /** Its spaces. The spaces inside these belong to it too. */
    spaces: string[];
  }
}
