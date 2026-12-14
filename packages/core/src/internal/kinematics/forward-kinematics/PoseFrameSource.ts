import type { IPoseFrames } from "./IPoseFrames";
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";

/** Compose one requested row, a fixed demand or every row of a pose snapshot. */
export type PoseFrameSource = (
  demand?: IPreparedPoseDemand | number,
  channel?: "position" | "rotation",
) => IPoseFrames;
