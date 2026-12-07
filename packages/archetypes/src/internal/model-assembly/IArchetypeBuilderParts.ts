import type {
  IAutoMovieMaterial,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import type { AutoMovieArchetypeFriction } from "../../core/AutoMovieArchetypeFriction";

/**
 * One builder's parts and the shared material/mass records they use.
 */
export interface IArchetypeBuilderParts {
  /**
   * Producer name used only in duplicate-id diagnostics.
   */
  archetype: string;

  /**
   * Local parts, handed to the built archetype.
   */
  parts: IAutoMovieModelPart[];

  /**
   * One optical material per normalized colour.
   */
  materials: Map<string, IAutoMovieMaterial>;

  /**
   * Authored relative densities by part id.
   */
  density: Record<string, number>;

  /**
   * Authored mass weights by part id.
   */
  shares: Record<string, number>;

  /**
   * Declared physical surfaces by part id.
   */
  surfaces: Record<string, AutoMovieArchetypeFriction.Material>;

  /**
   * Explicit convex cells; primitive parts need no extra record.
   */
  cells: Map<string, AutoMovieArchetypeConvexCell.ICell>;
}
