import type { IAutoMovieProductionWaveSourceFormat } from "./IAutoMovieProductionWaveSourceFormat";

/**
 * A `WAVEFORMATEXTENSIBLE` source of 16-bit PCM, its speakers declared by the
 * channel mask.
 */
export type IAutoMovieProductionWaveSourceFormatExtensiblePcm =
  IAutoMovieProductionWaveSourceFormat.IFacts &
    IAutoMovieProductionWaveSourceFormat.IExtensibleHeader &
    IAutoMovieProductionWaveSourceFormat.IPcm &
    IAutoMovieProductionWaveSourceFormat.IPcmSubFormat &
    (
      | IAutoMovieProductionWaveSourceFormat.IMono<IAutoMovieProductionWaveSourceFormat.IMonoMask>
      | IAutoMovieProductionWaveSourceFormat.IStereo<IAutoMovieProductionWaveSourceFormat.IStereoMask>
    );
