import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanFollow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "../action-channels/HUMAN_CHANNEL_ORDER";
import { prepareHumanLimbSeeds } from "../action-preparation/prepareHumanLimbSeeds";
import { rankHumanTrack } from "../part-composition/rankHumanTrack";
import { HUMAN_POSTURE_LIMBS } from "../body-kinematics/HUMAN_POSTURE_LIMBS";
import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import type { IPreparedPostureLaid } from "../prepared-track-sampling/IPreparedPostureLaid";
import { composeHumanSegment } from "../part-composition/composeHumanSegment";
import { humanMotionChannels } from "../action-channels/humanMotionChannels";
import type { IOpenTrack as IPrepareLayPreparedPostureOpenTrack } from "../prepared-track-sampling/prepare-lay-prepared-posture/IOpenTrack";
import { OPENED_SAMPLE as PREPARE_LAY_PREPARED_POSTURE_OPENED_SAMPLE } from "../prepared-track-sampling/prepare-lay-prepared-posture/OPENED_SAMPLE";
import type { ISegment as IComposeHumanSegmentSegment } from "../part-composition/compose-human-segment/ISegment";
import type { IPostureWithSample as IPrepareLayPreparedPosturePostureWithSample } from "../prepared-track-sampling/prepare-lay-prepared-posture/IPostureWithSample";

/*
 * Solve what a placed action's limb goals are closed from, once, on the action
 * as its own tracks compose it: the root and the trunk as every track of it
 * leaves them, and the goals its posture leaves open, less a limb that a track
 * of it closes on a goal of its own then.
 */
export function fitHumanSegment(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
): IAutoMovieMotionHumanPrepared {
  const motion: IAutoMovieMotionHumanPrepared = segment.motion;
  // The temporary opening leaves other actors, carried holds and overlays out.
  // Retain cold reads where its own writers can still observe a live placement.
  let share: boolean =
    motion.inputs.length === 0 &&
    motion.drives.length === 0 &&
    motion.launches.length === 0 &&
    motion.contacts.every(({ support }) => support.kind === "ground") &&
    segment.context.carrier === undefined &&
    segment.anchors === undefined &&
    segment.stops.length === 0;
  const postures: IAutoMovieMotionHumanPreparedPosture[] = [];
  for (const track of motion.tracks) {
    if (track.type !== "posture") continue;
    if (
      (track.follows?.length ?? 0) !== 0 ||
      track.stop !== undefined ||
      track.placed !== undefined ||
      track.preparePlaced !== undefined
    )
      share = false;
    if (postures[track.slot] === undefined) postures[track.slot] = track;
  }
  return {
    ...motion,
    tracks: motion.tracks.map(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): IAutoMovieMotionHumanPreparedTrack => {
        if (track.type !== "goals") return track;
        const posture: IAutoMovieMotionHumanPreparedPosture =
          postures[track.slot]!;
        const open: (t: number) => IAutoMovieMotionHumanPosture = prepareOpened(
          person,
          segment,
          posture,
        );
        const samples: Map<number, IAutoMovieMotionHumanPosture> | undefined =
          share ? new Map() : undefined;
        try {
          const fits = prepareHumanLimbSeeds({
            body: person.performer.body,
            entry: segment.context.entry.pose,
            end: motion.end,
            events: motion.events,
            contacts: motion.contacts,
            posture: samples === undefined ? open : read,
            ...(posture.legsStill === undefined || moved(motion, posture)
              ? {}
              : { legsStill: posture.legsStill }),
          });
          return { ...track, fits };
        } finally {
          // Only this goal slot's seed preparation owns these samples.
          samples?.clear();
        }

        function read(t: number): IAutoMovieMotionHumanPosture {
          const prior: IAutoMovieMotionHumanPosture | undefined = samples!.get(t);
          if (prior !== undefined) return prior;
          const opened: IAutoMovieMotionHumanPosture = open(t);
          samples!.set(t, opened);
          return opened;
        }
      },
    ),
  };
}

/*
 * The action's posture at one of its own seconds with its goals open, less an
 * arm that follows a partner live then, whose follower plans it there.
 */
function prepareOpened(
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
    [PREPARE_LAY_PREPARED_POSTURE_OPENED_SAMPLE]: true,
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
  function readSample(t: number): Pick<IPreparedPostureLaid, "read" | "assembled"> {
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
      [PREPARE_LAY_PREPARED_POSTURE_OPENED_SAMPLE]: laid,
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
          ({ start, end }: IWindow): boolean => start <= t && t < end,
        )
      )
        open[limb] = assembled.limbs[limb];
    if (read.digits !== undefined) shown.digits = read.digits;
    shown.limbs = open;
    return shown;
  };
}

/*
 * Read the plan without its live follower channels while seeding the other
 * limbs. A follow through the action's end also applies at the clamped end.
 */
function prepareReadUnfollowed(
  track: IAutoMovieMotionHumanPreparedPosture,
  motionEnd: number,
): IAutoMovieMotionHumanPreparedPosture["read"] {
  const { follows, prepareRead, read }: IAutoMovieMotionHumanPreparedPosture =
    track;
  if (follows === undefined || follows.length === 0 || prepareRead === undefined)
    return read;
  const windows: readonly IAutoMovieMotionHumanFollow[] = follows.map(
    ({ channel, start, end }: IAutoMovieMotionHumanFollow): IAutoMovieMotionHumanFollow => ({
      channel,
      start,
      end: end >= motionEnd ? Infinity : end,
    }),
  );
  const times: readonly number[] = windows
    .flatMap(({ start, end }: IWindow): number[] => [start, end])
    .sort((a: number, b: number): number => a - b)
    .filter(
      (time: number, index: number, all: readonly number[]): boolean =>
        time !== Infinity && (index === 0 || time !== all[index - 1]),
    );
  const demands: readonly IFollowDemand[] = times.map(
    (time: number): IFollowDemand => {
      const open: AutoMovieMotionHumanChannel[] = HUMAN_CHANNEL_ORDER.filter(
        (channel: AutoMovieMotionHumanChannel): boolean =>
          !windows.some(
            (follow: IAutoMovieMotionHumanFollow): boolean =>
              follow.channel === channel &&
              follow.start <= time &&
              time < follow.end,
          ),
      );
      return {
        time,
        read:
          open.length === HUMAN_CHANNEL_ORDER.length
            ? read
            : prepareRead.call(track, open),
      };
    },
  );
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      demands.length,
      (index: number): number => demands[index]!.time,
    );
  return (
    ...[t, projection, evaluation]: Parameters<typeof read>
  ): IAutoMovieMotionHumanPosture =>
    (demands[after(t) - 1]?.read ?? read)(t, projection, evaluation);
}

/*
 * Gather closure windows for the posture's limbs from the action's limb tracks
 * and the posture's live follows.
 */
function prepareClosed(
  motion: IAutoMovieMotionHumanPrepared,
  posture: IAutoMovieMotionHumanPreparedPosture,
): readonly IOpened[] {
  const windows: Partial<Record<AutoMovieMotionHumanChannel, IWindow[]>> = {};
  const limbs: IOpened[] = [];
  for (const limb of HUMAN_POSTURE_LIMBS) {
    if (!posture.channels.includes(limb)) continue;
    const own: IWindow[] = [];
    windows[limb] = own;
    limbs.push({ limb, windows: own });
  }
  if (limbs.length === 0) return limbs;

  for (const track of motion.tracks) {
    if (track.type !== "limb") continue;
    const own: IWindow[] | undefined = windows[track.limb];
    if (
      own !== undefined &&
      track.weight === undefined &&
      track.mask === undefined
    )
      own.push(window(track));
  }
  for (const follow of posture.follows ?? [])
    windows[follow.channel]?.push(window(follow));
  return limbs;

  function window({ start, end }: IWindow): IWindow {
    // A window that runs to the motion's end holds there.
    return { start, end: end >= motion.end ? Infinity : end };
  }
}

/*
 * Whether a track besides a posture moves what its legs' fit reads.
 */
function moved(
  motion: IAutoMovieMotionHumanPrepared,
  posture: IAutoMovieMotionHumanPreparedPosture,
): boolean {
  return humanMotionChannels({
    tracks: motion.tracks.filter(
      (track: IAutoMovieMotionHumanPreparedTrack): boolean => track !== posture,
    ),
  }).some(
    (channel: AutoMovieMotionHumanChannel): boolean =>
      channel === "root" ||
      channel === "trunk" ||
      channel === "leftLeg" ||
      channel === "rightLeg",
  );
}

/*
 * The action seconds a limb is closed over.
 */
interface IWindow {
  /* The first. */
  start: number;

  /* The one it is open again at. */
  end: number;
}

/* A read with the channel demand that begins at this second. */
interface IFollowDemand {
  time: number;
  read: IAutoMovieMotionHumanPreparedPosture["read"];
}

/*
 * A limb whose goal the posture may leave open.
 */
interface IOpened {
  /* The limb. */
  limb: AutoMovieHumanLimb;

  /* The windows in which it is closed. */
  windows: IWindow[];
}
