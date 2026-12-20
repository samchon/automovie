import type { IAutoMovieMotionTake } from "@automovie/interface";

/** Structural decode and the exact file used for subsequent admission. */
export interface IMotionTakeArtifact {
  readonly take: IAutoMovieMotionTake;
  readonly bytes: Uint8Array;
  readonly sha256: string;
}
