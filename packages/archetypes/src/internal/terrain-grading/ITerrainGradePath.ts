import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ITerrainGradeSegment } from "./ITerrainGradeSegment";

/**
 * One resolved grade corridor sharing path coordinates with the runtime route.
 */
export interface ITerrainGradePath {
  /**
   * Stable local key and scoped diagnostic identity.
   */
  name: string;
  id: string;

  /**
   * Corridor and shoulder metres.
   */
  radius: number;
  shoulder: number;

  /**
   * Maximum absolute slope, in metres per metre, if constrained.
   */
  maxSlope: number | undefined;

  /**
   * Ordered world waypoints and the hard anchors among them.
   */
  points: IAutoMovieVector3[];
  fixed: boolean[];

  /**
   * Graded segments in order.
   */
  segments: ITerrainGradeSegment[];
}
