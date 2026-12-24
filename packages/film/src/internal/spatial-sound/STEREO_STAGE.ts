import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISoundStage } from "./ISoundStage";

/**
 * The pair of a mix that declares no layout. It has no angles, so a source lies
 * between its two loudspeakers by its sideways share alone.
 */
export const STEREO_STAGE: ISoundStage = {
  channels: 2,
  speakers: 2,
  everywhere: [1, 1],
  place: ({ x }: IAutoMovieVector3, gains: Float64Array): void => {
    const pan: number = Math.min(1, Math.max(-1, x));
    gains[0] = Math.sqrt((1 - pan) * 0.5);
    gains[1] = Math.sqrt((1 + pan) * 0.5);
  },
};
