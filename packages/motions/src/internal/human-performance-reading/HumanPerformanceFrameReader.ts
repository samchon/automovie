import type { AutoMovieMotionHumanChannel } from "@automovie/interface";
import type { IHumanFrame } from "../../perform/internal/IHumanFrame";

/** A displayed frame and its optional motion channel demand. */
export type HumanPerformanceFrameReader = (
  t: number,
  channels?: readonly AutoMovieMotionHumanChannel[],
) => IHumanFrame;
