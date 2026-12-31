import type { ISurfaceGapDriftKnown } from "./ISurfaceGapDriftKnown";
import type { ISurfaceGapDriftUndecided } from "./ISurfaceGapDriftUndecided";

/** How the place where two surfaces are nearest travels over both of them, or why no rate tells it. */
export type ISurfaceGapDrift = ISurfaceGapDriftKnown | ISurfaceGapDriftUndecided;
