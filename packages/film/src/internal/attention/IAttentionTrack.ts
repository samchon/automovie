import type { IAutoMovieCompilerFilm, IAutoMovieMotionInterval } from "@automovie/interface";

import type { IAttentionPose } from "./IAttentionPose";

export interface IAttentionTrack {
  readonly index: number;
  readonly subject: string;
  readonly holds: IAutoMovieMotionInterval[];
  readonly spans: IAutoMovieCompilerFilm.IAttentionSpan[];
  hold: number;
  previous: IAttentionPose | null;
  start: number | null;
}
