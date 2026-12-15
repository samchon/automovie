import type { IAutoMovieProductionWaveSourceFormat } from "./IAutoMovieProductionWaveSourceFormat";

/**
 * A legacy `WAVEFORMATEX` source: 16-bit PCM or 32-bit float, mono or stereo,
 * with the default speaker semantics implied.
 */
export type IAutoMovieProductionWaveSourceFormatLegacy =
  IAutoMovieProductionWaveSourceFormat.IFacts &
    IAutoMovieProductionWaveSourceFormat.ILegacyHeader &
    (
      | IAutoMovieProductionWaveSourceFormat.IPcm
      | IAutoMovieProductionWaveSourceFormat.IFloat
    ) &
    (
      | IAutoMovieProductionWaveSourceFormat.IMono<IAutoMovieProductionWaveSourceFormat.ILegacyLayout>
      | IAutoMovieProductionWaveSourceFormat.IStereo<IAutoMovieProductionWaveSourceFormat.ILegacyLayout>
    );
