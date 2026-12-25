import type { IOtioClip } from "./IOtioClip";

/** One level of the picture, laid on the output frame grid from frame zero. */
export interface IOtioTrack {
  /** Id of the layer, or null for the entries of the cut. */
  layer: string | null;

  /** Clips and gaps end to end. */
  clips: IOtioClip[];
}
