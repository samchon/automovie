import type { IAutoMovieProductionSoundRaster } from "@automovie/interface";

/**
 * Default pixel size of each delivered sound-evidence picture.
 *
 * The waveform and spectrogram writers draw at these sizes, and render's
 * `resolveProductionPngProfile` requires them of the delivered files.
 */
export const AutoMovieEngineProductionSoundEvidenceRasters: Readonly<
  Record<
    "waveform" | "spectrogram",
    Readonly<Pick<IAutoMovieProductionSoundRaster, "width" | "height">>
  >
> = {
  waveform: { width: 960, height: 240 },
  spectrogram: { width: 512, height: 192 },
};
