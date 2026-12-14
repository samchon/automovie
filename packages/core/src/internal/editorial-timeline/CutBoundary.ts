import type { ICutBoundaryFault } from "./ICutBoundaryFault";
import type { ICutBoundarySample } from "./ICutBoundarySample";

/** One boundary sample, or the sampling fault that prevented it. */
export type CutBoundary = ICutBoundarySample | ICutBoundaryFault;
