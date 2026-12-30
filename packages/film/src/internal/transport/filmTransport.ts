import type {
  IAutoMovieCompilerFilm,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import { measureStagedAttention } from "../attention/measureStagedAttention";
import { prepareBuildup } from "../buildup/prepareBuildup";
import { holdDeliveryClip } from "../delivery/holdDeliveryClip";
import { placeSurfaceSwitch } from "../delivery/placeSurfaceSwitch";
import { shareSurfaceTolerance } from "../delivery/shareSurfaceTolerance";
import { simplifySurfaceMotion } from "../delivery/simplifySurfaceMotion";
import { crop } from "../inspection/crop";
import { keypoints } from "../inspection/keypoints";
import { occlusion } from "../inspection/occlusion";
import { pinhole } from "../inspection/pinhole";
import { resolveShotLighting } from "../lighting/resolveShotLighting";
import { LIP_SYNC_LAG_MILLISECONDS } from "../lip-sync/LIP_SYNC_LAG_MILLISECONDS";
import { LIP_SYNC_LEAD_MILLISECONDS } from "../lip-sync/LIP_SYNC_LEAD_MILLISECONDS";
import { createLoudnessMeter } from "../loudness-metering/createLoudnessMeter";
import { readClock } from "../production-clock/readClock";
import { ProductionReader } from "../reader/ProductionReader";
import { boundary } from "../reader/boundary";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import { audioStarts } from "./audioStarts";
import { playback } from "./playback";

function readProductionSound(
  production: IAutoMovieProductionReader,
): ReturnType<IAutoMovieCompilerFilm["sound"]> {
  if (production instanceof ProductionReader) return production.sound();
  return {
    success: false,
    value: null,
    errors: [
      productionSoundFinding(
        "coverage",
        "$input.production",
        production.sequenceId,
        "A retained production",
        "The production has no retained sound sources.",
        "Prepare the sequence before mixing its sound.",
      ),
    ],
  };
}

const FILM_TRANSPORT: Pick<
  IAutoMovieCompilerFilm,
  | "clock"
  | "crop"
  | "pinhole"
  | "keypoints"
  | "occlusion"
  | "boundary"
  | "playback"
  | "audioStarts"
  | "lighting"
  | "buildup"
  | "attention"
  | "sound"
  | "createLoudnessMeter"
  | "lipSyncLimits"
  | "simplifySurfaceMotion"
  | "placeSurfaceSwitch"
  | "holdDeliveryClip"
  | "shareSurfaceTolerance"
> = Object.freeze({
  clock: Object.freeze(readClock()),
  crop,
  pinhole,
  keypoints,
  occlusion,
  boundary,
  playback,
  audioStarts,
  lighting: resolveShotLighting,
  buildup: prepareBuildup,
  attention: measureStagedAttention,
  sound: readProductionSound,
  createLoudnessMeter,
  lipSyncLimits: Object.freeze({
    leadMilliseconds: LIP_SYNC_LEAD_MILLISECONDS,
    lagMilliseconds: LIP_SYNC_LAG_MILLISECONDS,
  }),
  simplifySurfaceMotion,
  placeSurfaceSwitch,
  holdDeliveryClip,
  shareSurfaceTolerance,
});

/**
 * Stateless film clock, camera/inspection helpers, playback transport, sound
 * measures, retained-production sound, and delivery planning operations.
 */
export function filmTransport(): typeof FILM_TRANSPORT {
  return FILM_TRANSPORT;
}
