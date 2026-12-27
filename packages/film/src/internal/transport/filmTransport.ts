import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import { holdDeliveryClip } from "../delivery/holdDeliveryClip";
import { placeSurfaceSwitch } from "../delivery/placeSurfaceSwitch";
import { shareSurfaceTolerance } from "../delivery/shareSurfaceTolerance";
import { simplifySurfaceMotion } from "../delivery/simplifySurfaceMotion";
import { readClock } from "../production-clock/readClock";
import { audioStarts } from "./audioStarts";
import { playback } from "./playback";

/**
 * Stateless film clock, playback transport, audio cue scheduling and delivery
 * planning operations.
 */
export function filmTransport(): Pick<
  IAutoMovieCompilerFilm,
  "clock" | "playback" | "audioStarts"
> &
  Required<
    Pick<
      IAutoMovieCompilerFilm,
      | "simplifySurfaceMotion"
      | "placeSurfaceSwitch"
      | "holdDeliveryClip"
      | "shareSurfaceTolerance"
    >
  > {
  return {
    clock: readClock(),
    playback,
    audioStarts,
    simplifySurfaceMotion,
    placeSurfaceSwitch,
    holdDeliveryClip,
    shareSurfaceTolerance,
  };
}
