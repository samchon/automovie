import type { AutoMovieMotionHumanChannel } from "@automovie/interface";
import { prepareReadsPreparedTrack } from "../prepared-track-sampling/prepareReadsPreparedTrack";

import type { Lay } from "./Lay";

/**
 * One track, prepared.
 */
export interface IStep {
  /** Whether a read needs it. */
  reads: ReturnType<typeof prepareReadsPreparedTrack>;

  /** Channels whose preceding joint edits place the frame this track reads. */
  dependencies?: readonly AutoMovieMotionHumanChannel[];

  /** What it lays over the tracks so far. */
  lay: Lay;
}
