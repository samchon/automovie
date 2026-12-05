import type {
  IAutoMovieFootContactWindow,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";
import type { ITimedPosition } from "./ITimedPosition";

/**
 * Sample one admitted contact window through its motion and rig's prepared
 * pose reader. The contact's rig position has already been resolved.
 */
export function sampleWindow(
  contact: IAutoMovieFootContactWindow,
  sampleRate: number,
  bone: number,
  readPose: (t: number) => IAutoMovieResolvedBone[],
): ITimedPosition[] {
  return AutoMovieEngineMotionSampling.prepareWindowSampleTimes(
    contact.start,
    contact.end,
    sampleRate,
  ).map((time): ITimedPosition => ({
    time,
    position: readPose(time)[bone]!.worldPosition,
  }));
}
