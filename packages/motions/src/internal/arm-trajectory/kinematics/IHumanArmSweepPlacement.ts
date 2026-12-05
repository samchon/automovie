import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

/**
 * The placed shape parts needed by the signed-distance gradient.
 */
type Placement = Pick<IAutoMovieMotionHumanArmGeometry.IShape, "pose" | "shape">;

export type { Placement as IHumanArmSweepPlacement };
