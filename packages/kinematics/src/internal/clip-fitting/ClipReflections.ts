import type { IAutoMovieTrack } from "@automovie/interface";

/** The scale components that change branch at a given source second. */
export type ClipReflections = Map<number, {
  readonly track: IAutoMovieTrack;
  readonly axis: number;
  readonly before: boolean;
  readonly after: boolean;
}[]>;
