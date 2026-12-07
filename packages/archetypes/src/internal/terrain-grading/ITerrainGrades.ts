import type {
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITerrainGradePath } from "./ITerrainGradePath";
import type { ITerrainGradePoint } from "./ITerrainGradePoint";

/**
 * Prepared scene placement constraints and their base-height reader.
 */
export interface ITerrainGrades {
  /**
   * Narrowest apron or path feature whose bake requires more than one cell.
   */
  featureSize: number;

  /**
   * Common level of all grade constraints, when every grade is at one height.
   */
  commonLevel: number | undefined;

  /**
   * Resolved paths, in authored order.
   */
  paths: ITerrainGradePath[];

  /**
   * Grade pads whose structures own support inside their footprint.
   */
  cuts: IAutoMovieVector3[][];

  /**
   * One continuous blend away from the declared hard grade regions.
   */
  height: (point: ITerrainGradePoint) => number;

  /**
   * Closest paved, raised or deliberately cleared source within a trunk's
   * protection radius.
   */
  protectedArea: (
    center: IAutoMoviePlanarPoint,
    radius: number,
  ) => string | null;
}
