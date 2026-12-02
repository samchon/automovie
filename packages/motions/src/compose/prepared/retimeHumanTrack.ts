import type {
  IAutoMovieMotionHumanFollow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionWeaponContact,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanRetiming } from "./IHumanRetiming";
import { retimeHumanCurve } from "./retimeHumanCurve";
import { retimeHumanFits } from "./retimeHumanFits";
import { retimeHumanSpan } from "./retimeHumanSpan";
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
        ...(track.legsStill === undefined
          ? {}
          : {
              legsStill: {
                start: offset + scale * track.legsStill.start,
                end: offset + scale * track.legsStill.end,
              },
            }),
        ...(track.follows === undefined
          ? {}
          : {
              follows: track.follows.map(
                (
                  follow: IAutoMovieMotionHumanFollow,
                ): IAutoMovieMotionHumanFollow =>
                  retimeHumanSpan(follow, retiming),
              ),
            }),
        ...(track.still === undefined
          ? {}
          : {
              still: {
                start: offset + scale * track.still.start,
                end: offset + scale * track.still.end,
              },
            }),
        ...retimePlaced(track, retiming),
        ...retimeStop(track, retiming),
        read: retimeRead(track.read, retiming),
      };
    case "goals":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming),
        ...(track.fits === undefined
          ? {}
          : { fits: retimeHumanFits(track.fits, retiming) }),
      };
    case "aim":
    case "level":
      return { ...track, ...retimeHumanTrackBase(track, retiming) };
  }
}

/*
 * A posture's reader, read at the second it stands for.
 */
function retimeRead(
  read: IAutoMovieMotionHumanPreparedPosture["read"],
  { offset, scale }: IHumanRetiming,
): IAutoMovieMotionHumanPreparedPosture["read"] {
  return (t: number): IAutoMovieMotionHumanPosture =>
    read((t - offset) / scale);
}

/*
 * What a posture writes over the pose displayed, at the second it stands for.
 */
function retimePlaced(
  { placed }: IAutoMovieMotionHumanPreparedPosture,
  { offset, scale }: IHumanRetiming,
): Pick<IAutoMovieMotionHumanPreparedPosture, "placed"> {
  return placed === undefined
    ? {}
    : {
        placed: (t: number, pose: IAutoMoviePose): IAutoMoviePose | undefined =>
          placed((t - offset) / scale, pose),
      };
}

/*
 * A posture's reader under its stops, read at the second it stands for.
 */
function retimeStop(
  { stop }: IAutoMovieMotionHumanPreparedPosture,
  retiming: IHumanRetiming,
): Pick<IAutoMovieMotionHumanPreparedPosture, "stop"> {
  return stop === undefined
    ? {}
    : {
        stop: (
          contacts: readonly IAutoMovieMotionWeaponContact[],
        ): IAutoMovieMotionHumanPreparedPosture["read"] =>
          retimeRead(stop(contacts), retiming),
      };
}
