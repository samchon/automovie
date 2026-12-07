import type {
  IAutoMovieIndexedSoftCloth,
  IAutoMovieSoftBodyResolvedAnchor,
} from "@automovie/interface";

/** Fixed inputs used to place and check the pin samples. */
export interface IPinSchedule {
  readonly pins: readonly (readonly IAutoMovieSoftBodyResolvedAnchor[])[];
  readonly start: number;
  readonly dt: number;
  readonly domain: IAutoMovieIndexedSoftCloth;
}
