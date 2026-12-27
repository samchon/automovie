import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import { holdDeliveryClip } from "../delivery/holdDeliveryClip";
import { placeSurfaceSwitch } from "../delivery/placeSurfaceSwitch";
import { shareSurfaceTolerance } from "../delivery/shareSurfaceTolerance";
import { simplifySurfaceMotion } from "../delivery/simplifySurfaceMotion";
import { LIP_SYNC_LAG_MILLISECONDS } from "../lip-sync/LIP_SYNC_LAG_MILLISECONDS";
import { LIP_SYNC_LEAD_MILLISECONDS } from "../lip-sync/LIP_SYNC_LEAD_MILLISECONDS";
import { createLoudnessMeter } from "../loudness-metering/createLoudnessMeter";
import { readClock } from "../production-clock/readClock";
import { audioStarts } from "./audioStarts";
import { playback } from "./playback";

/**
 * Stateless film clock, playback transport, audio cue scheduling, sound measures and
 * delivery planning operations.
 */
export function filmTransport(): Pick<
  IAutoMovieCompilerFilm,
  | "clock"
  | "playback"
  | "audioStarts"
  | "createLoudnessMeter"
  | "lipSyncLimits"
  | "simplifySurfaceMotion"
  | "placeSurfaceSwitch"
  | "holdDeliveryClip"
  | "shareSurfaceTolerance"
> {
  return {
    clock: readClock(),
    playback,
    audioStarts,
    createLoudnessMeter,
    lipSyncLimits: {
      leadMilliseconds: LIP_SYNC_LEAD_MILLISECONDS,
      lagMilliseconds: LIP_SYNC_LAG_MILLISECONDS,
    },
    simplifySurfaceMotion,
    placeSurfaceSwitch,
    holdDeliveryClip,
    shareSurfaceTolerance,
  };
}
