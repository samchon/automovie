import type { IAutoMovieMotionHumanPreparedTrack } from "@automovie/interface";

/** A track that can write after the carrier without solving body goals. */
export type OverlayTrack = Extract<
  IAutoMovieMotionHumanPreparedTrack,
  { type: "joint" | "posture" }
>;
