import type { IAutoMovieProductionSoundRaster } from "@automovie/interface";

/** Default pixel size of each delivered sound-evidence picture. */
export const SOUND_EVIDENCE_RASTERS: Readonly<
  Record<
    "waveform" | "spectrogram",
    Readonly<Pick<IAutoMovieProductionSoundRaster, "width" | "height">>
  >
> = {
  waveform: { width: 960, height: 240 },
  spectrogram: { width: 512, height: 192 },
};
