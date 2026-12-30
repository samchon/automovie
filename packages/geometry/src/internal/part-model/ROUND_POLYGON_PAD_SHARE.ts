import { AutoMovieGeometryTolerance } from "../../math/algebra/AutoMovieGeometryTolerance";

/**
 * Reserve the radius error budget in the broad phase. The actual projected
 * ring uses less than this margin, including between consecutive vertices.
 */
export const ROUND_POLYGON_PAD_SHARE: number = AutoMovieGeometryTolerance.POLICY.maxRelativeSize;
