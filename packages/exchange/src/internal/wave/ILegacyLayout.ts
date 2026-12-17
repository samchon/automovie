import type {
  IAutoMovieProductionWaveSourceFormat,
} from "@automovie/interface";

/** Implicit mono or stereo speaker assignment for a legacy format header. */
export type ILegacyLayout =
  | IAutoMovieProductionWaveSourceFormat.IMono<IAutoMovieProductionWaveSourceFormat.ILegacyLayout>
  | IAutoMovieProductionWaveSourceFormat.IStereo<IAutoMovieProductionWaveSourceFormat.ILegacyLayout>;
