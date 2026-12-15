import type { IAutoMovieProductionWaveSourceFormat } from "./IAutoMovieProductionWaveSourceFormat";

/**
 * A `WAVEFORMATEXTENSIBLE` source of 32-bit IEEE float, its speakers declared
 * by the channel mask.
 */
export type IAutoMovieProductionWaveSourceFormatExtensibleFloat =
  IAutoMovieProductionWaveSourceFormat.IFacts &
    IAutoMovieProductionWaveSourceFormat.IExtensibleHeader &
    IAutoMovieProductionWaveSourceFormat.IFloat &
    IAutoMovieProductionWaveSourceFormat.IFloatSubFormat &
    (
      | IAutoMovieProductionWaveSourceFormat.IMono<IAutoMovieProductionWaveSourceFormat.IMonoMask>
      | IAutoMovieProductionWaveSourceFormat.IStereo<IAutoMovieProductionWaveSourceFormat.IStereoMask>
    );
