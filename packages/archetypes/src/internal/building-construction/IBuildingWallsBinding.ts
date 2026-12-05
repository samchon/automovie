import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";

/**
 * An authored aperture with its orientation in the chosen wall.
 */
export interface IBuildingWallsBinding {
  /**
   * Opening in the original metre plan.
   */
  readonly opening: AutoMovieArchetypeEnvironment.IBuildingOpening;

  /**
   * Whether a half-turn carries wall +Z into the requested opening direction.
   */
  readonly turn: boolean;
}
