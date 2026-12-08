import type { IAutoMovieProfilePoint } from "@automovie/interface";

import type { IBuildingWallsBinding } from "./IBuildingWallsBinding";

/*
 * Normalized plan segments and their authored aperture bindings.
 */
/**
 * One positive-length wall in a local XZ storey.
 */
export interface IBuildingWallsWall {
  /**
   * Deterministic coordinate key within the level.
   */
  readonly key: string;

  /**
   * Canonical segment start.
   */
  readonly from: IAutoMovieProfilePoint;

  /**
   * Canonical segment end.
   */
  readonly to: IAutoMovieProfilePoint;

  /**
   * Room id on the local +Z side, or null outside.
   */
  left: string | null;

  /**
   * Room id on the local -Z side, or null outside.
   */
  right: string | null;

  /**
   * Apertures in this wall in declared order.
   */
  readonly openings: IBuildingWallsBinding[];
}
