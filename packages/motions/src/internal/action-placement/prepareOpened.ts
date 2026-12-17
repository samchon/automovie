import type {
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import type { ISegment as IComposeHumanSegmentSegment } from "../part-composition/compose-human-segment/ISegment";
import { composeHumanSegment } from "../part-composition/composeHumanSegment";
import { rankHumanTrack } from "../part-composition/rankHumanTrack";
import type { IPreparedPostureLaid } from "../prepared-track-sampling/IPreparedPostureLaid";
import type { IOpenTrack as IPrepareLayPreparedPostureOpenTrack } from "../prepared-track-sampling/prepare-lay-prepared-posture/IOpenTrack";
import type { IPostureWithSample as IPrepareLayPreparedPosturePostureWithSample } from "../prepared-track-sampling/prepare-lay-prepared-posture/IPostureWithSample";
import type { IClosedLimbWindow } from "./IClosedLimbWindow";
import type { IOpened } from "./IOpened";
import { prepareClosed } from "./prepareClosed";
import { prepareReadUnfollowed } from "./prepareReadUnfollowed";

/**
 * The action's posture at one of its own seconds with its goals open, less an
 * arm that follows a partner live then, whose follower plans it there.
 */
export function prepareOpened(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  posture: IAutoMovieMotionHumanPreparedPosture,
): (t: number) => IAutoMovieMotionHumanPosture {
  const { body } = person.performer;
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const { offset: start }: IAutoMovieMotionHumanSegment = segment;
  const end: number = segment.motion.end;
  const readOpen: IAutoMovieMotionHumanPreparedPosture["read"] =
    prepareReadUnfollowed(posture, end);
  const opened: IPrepareLayPreparedPostureOpenTrack = {
    ...posture,
    read: readOpen,
    keepLaid: true,
  };
  const trunk: IComposeHumanSegmentSegment = {
    ...segment,
    entryTime: -Infinity,
    stops: [],
    motion: {
      ...segment.motion,
      tracks: segment.motion.tracks
        .filter(
          (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
            rankHumanTrack(track) < 2,
        )
        .map(
          (
            track: IAutoMovieMotionHumanPreparedTrack,
          ): IAutoMovieMotionHumanPreparedTrack =>
            track === posture
              ? opened
              : track.type !== "posture" || track.follows === undefined
                ? track
                : { ...track, read: prepareReadUnfollowed(track, end) },
        ),
    },
  };
  const { leaf }: IAutoMovieMotionHumanComposed = composeHumanSegment(
    {
      performer: person.performer,
      segments: [trunk],
      overlays: [],
      holds: [],
      layers: [],
    },
    trunk,
  );
  const limbs: readonly IOpened[] = prepareClosed(segment.motion, posture);
  function readSample(
    t: number,
  ): Pick<IPreparedPostureLaid, "read" | "assembled"> {
    const read: IAutoMovieMotionHumanPosture = readOpen(t);
    return { read, assembled: assemble(read) };
  }
  return (t: number): IAutoMovieMotionHumanPosture => {
    const filmTime: number = start + t;
    // Placement can round the second passed back to the source reader.
    const separate: ReturnType<typeof readSample> | undefined = Object.is(
      t,
      filmTime - start,
    )
      ? undefined
      : readSample(t);
    const {
      laid,
      ...shown
    }: IPrepareLayPreparedPosturePostureWithSample = leaf(filmTime).posture;
    // The assembly turns goals with the source posture before projecting joints.
    const { read, assembled }: ReturnType<typeof readSample> =
      separate ?? laid ?? readSample(t);
    const open: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const { limb, windows } of limbs)
      if (
        assembled.limbs[limb] !== undefined &&
        !windows.some(
          ({ start, end }: IClosedLimbWindow): boolean => start <= t && t < end,
        )
      )
        open[limb] = assembled.limbs[limb];
    if (read.digits !== undefined) shown.digits = read.digits;
    shown.limbs = open;
    return shown;
  };
}
