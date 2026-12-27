import type { IAutoMovieProductionSoundRaster } from "@automovie/interface";

import { SOUND_EVIDENCE_RASTERS } from "../internal/sound-rasters/SOUND_EVIDENCE_RASTERS";

/**
 * Default pixel size of each delivered sound-evidence picture.
 *
 * The waveform and spectrogram writers draw at these sizes, and render's
 * `resolveProductionPngProfile` requires them of the delivered files.
 */
export const AutoMovieFilmProductionSoundEvidenceRasters: Readonly<
  Record<
    "waveform" | "spectrogram",
    Readonly<Pick<IAutoMovieProductionSoundRaster, "width" | "height">>
  >
> = SOUND_EVIDENCE_RASTERS;
