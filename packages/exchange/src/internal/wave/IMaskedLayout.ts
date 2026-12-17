import type {
  IAutoMovieProductionWaveSourceFormat,
} from "@automovie/interface";

/** Speaker assignment established by the extensible format channel mask. */
export type IMaskedLayout =
  | IAutoMovieProductionWaveSourceFormat.IMono<IAutoMovieProductionWaveSourceFormat.IMonoMask>
  | IAutoMovieProductionWaveSourceFormat.IStereo<IAutoMovieProductionWaveSourceFormat.IStereoMask>;
