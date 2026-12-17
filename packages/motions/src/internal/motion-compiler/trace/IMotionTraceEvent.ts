import type { IMotionConservative } from "./IMotionConservative";
import type { IMotionCounter } from "./IMotionCounter";
import type { IMotionEliminated } from "./IMotionEliminated";
import type { IMotionFiltered } from "./IMotionFiltered";
import type { IMotionPublished } from "./IMotionPublished";
import type { IMotionRefused } from "./IMotionRefused";
import type { IMotionRetained } from "./IMotionRetained";
import type { IMotionShared } from "./IMotionShared";

/**
 * One decision or finding at its own occurrence. A shared computation can
 * still publish separate findings. Schedule and settlement times are film seconds.
 */
export type IMotionTraceEvent =
  | IMotionCounter
  | IMotionRetained
  | IMotionEliminated
  | IMotionShared
  | IMotionConservative
  | IMotionRefused
  | IMotionPublished
  | IMotionFiltered;
