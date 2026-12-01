import type {
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import type { IHumanRetiming } from "./IHumanRetiming";
import { retimeHumanCurve } from "./retimeHumanCurve";
import { retimeHumanTrackBase } from "./retimeHumanTrackBase";

/*
 * A track moved in time, each of its curves by the chain rule and a posture
 * read at the second it stands for.
 */
export function retimeHumanTrack(
  track: IAutoMovieMotionHumanPreparedTrack,
  retiming: IHumanRetiming,
): IAutoMovieMotionHumanPreparedTrack {
  const { offset, scale }: IHumanRetiming = retiming;
  switch (track.type) {
    case "root":
    case "prop":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming),
        position: retimeHumanCurve(track.position, offset, scale),
        rotation: retimeHumanCurve(track.rotation, offset, scale),
      };
    case "joint":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming),
        angles: retimeHumanCurve(track.angles, offset, scale),
      };
    case "limb":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming),
        position: retimeHumanCurve(track.position, offset, scale),
        rotation: retimeHumanCurve(track.rotation, offset, scale),
        swivel: retimeHumanCurve(track.swivel, offset, scale),
        twist: retimeHumanCurve(track.twist, offset, scale),
      };
    case "compression":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming),
        depth: retimeHumanCurve(track.depth, offset, scale),
      };
    case "posture":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming),
        read: (
          seconds: number,
        ): IAutoMovieMotionHumanPreparedPosture.IRead =>
          track.read((seconds - offset) / scale),
      };
    case "goals":
    case "aim":
    case "level":
      return { ...track, ...retimeHumanTrackBase(track, retiming) };
  }
}
