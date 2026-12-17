import type { IAutoMovieEnvironmentPath } from "@automovie/interface";

import type { ITerrainPathPiece } from "./ITerrainPathPiece";
import type { ITerrainPathRun } from "./ITerrainPathRun";

/** A path in the world. */
export interface ITerrainRoute {
  /** What the author states. */
  readonly source: IAutoMovieEnvironmentPath;

  /** Its centre line. */
  readonly run: ITerrainPathRun;

  /** The ground that it grades, its margins included. */
  readonly beds: readonly ITerrainPathPiece[];

  /** The way itself. */
  readonly faces: readonly ITerrainPathPiece[];
}
