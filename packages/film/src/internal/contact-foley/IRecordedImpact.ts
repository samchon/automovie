import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IRecordedImpact {
  readonly striker: string | null;
  readonly velocity: Readonly<IAutoMovieVector3>;
}
