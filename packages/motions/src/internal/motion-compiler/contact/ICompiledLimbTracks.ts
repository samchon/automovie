import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanLimbTrackKeys } from "../../prepared-tracks/IHumanLimbTrackKeys";
import type { prepareHumanLimbTrackResult } from "../../prepared-tracks/prepareHumanLimbTrackResult";

/** A rig's direct pose assembly and its keyed fits during one preparation. */
export interface ICompiledLimbTracks {
  pose(posture: IAutoMovieMotionHumanPosture): IAutoMoviePose;
  fit(
    track: IHumanLimbTrackKeys,
  ): ReturnType<typeof prepareHumanLimbTrackResult>;
}
