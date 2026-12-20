import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGroupTrack } from "./IGroupTrack";

export interface IPreparedGroupContacts {
  readonly offsets: ReadonlyMap<string, IAutoMovieVector3>;
  read(instant: Reader.IInstant, rows: readonly ReturnType<IGroupTrack["sample"]>[]): readonly Reader.IGroupContact[];
}
