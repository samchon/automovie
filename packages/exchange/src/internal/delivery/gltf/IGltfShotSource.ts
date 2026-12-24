import type { IAutoMovieExportSource } from "@automovie/interface";

/** A shot occurrence whose every operand can be written. */
export interface IGltfShotSource {
  /** The segment with its settled binding. */
  readonly segment: IAutoMovieExportSource.ISegment & {
    readonly binding: IAutoMovieExportSource.IShot;
  };

  /** First displayed sample in seconds since the original opening. */
  readonly begin: number;

  /** Last displayed sample in seconds since the original opening. */
  readonly last: number;
}
