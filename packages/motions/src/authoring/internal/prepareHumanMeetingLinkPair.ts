import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionOscillator,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionOscillator,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChannel } from "../../internal/action-channels/motionHumanChannel";
import { HUMAN_KEY_FINEST } from "../../internal/action-preparation/HUMAN_KEY_FINEST";
import { joinHumanParts } from "../../internal/part-composition/joinHumanParts";
import { placeHumanKeys } from "../../internal/prepared-tracks/placeHumanKeys";
import { polynomialThroughReads } from "../../internal/prepared-tracks/polynomialThroughReads";
import {
  prepareBernsteinHumanSegment,
} from "../../internal/prepared-tracks/prepareBernsteinHumanSegment";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { prepareHumanRootTrack } from "../../internal/prepared-tracks/prepareHumanRootTrack";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedVector } from "../../internal/prepared-track-sampling/prepareReadPreparedVector";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import {
  prepareAssembleHumanPosture,
} from "../../internal/body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanEntry } from "../AutoMovieMotionHumanEntry";
import { prepareHumanBeneath } from "../../internal/reference-frames/prepareHumanBeneath";
import { prepareHumanMeetingLink } from "../../internal/meeting-contacts/prepareHumanMeetingLink";
import { prepareNativeStepFollow } from "../../internal/secondary-follow/prepareNativeStepFollow";
import { prepareStepFollowWindow } from "../../internal/secondary-follow/prepareStepFollowWindow";
import { prepareStepFootwork } from "./prepareStepFootwork";

/** Prepare both gait roots, retaining their world-space foot tracks. */
export function prepareHumanMeetingLinkPair<Instant extends string>(
  props: IAutoMovieMotionHumanMeeting.ILinkPair<Instant>,
): IAutoMovieMotionHumanMeeting.IPreparedLinkPair {
  const { leader, follower, compliance, restOffset } = props;
  const first: IAutoMovieMotionHumanActionContext = leader.context;
  const second: IAutoMovieMotionHumanActionContext = follower.context;
  const start: number = follower.phases.time(follower.start);
  const end: number = follower.phases.time(follower.end);
  const opening: number = second.offset + start - first.offset;
  const release: number = second.offset + end - first.offset;
  if (first.subject === second.subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant", axis: "pair", value: first.subject,
      reason: "both roles use the same performer", fix: "give each role its own performer",
    });
  if (start < 0 || end <= start || end > follower.phases.end || opening < 0 || release > leader.phases.end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "end", value: { start, end },
      feasible: { kind: "range", minimum: Math.max(0, first.offset - second.offset),
        maximum: Math.min(follower.phases.end, first.offset + leader.phases.end - second.offset), unit: "s" },
      reason: "the hold must span positive time on both actors' clocks",
      fix: "give both actors an action that covers the whole hold",
    });
  AutoMovieMotionHumanRefusal.Bound.within(
    "compliance.delay",
    compliance.delay,
    0,
    Infinity,
    "s",
  );
  AutoMovieMotionHumanRefusal.Bound.above(
    "compliance.damping",
    compliance.damping,
    0,
    "",
  );
  AutoMovieMotionHumanRefusal.Bound.above(
    "compliance.frequency",
    compliance.frequency,
    0,
    "Hz",
  );
  AutoMovieMotionHumanRefusal.Bound.within(
    "compliance.frequency",
    compliance.frequency,
    0,
    1 / (4 * HUMAN_KEY_FINEST),
    "Hz",
  );
  AutoMovieMotionHumanRefusal.Bound.within(
    "restOffset.y",
    restOffset.y,
    0,
    0,
    "m",
  );
  for (const context of [first, second]) {
    prepareStepFootwork.admitStepGround(context);
    for (const side of SIDES) {
      const support = AutoMovieMotionHumanEntry.support(context, `${side}Foot`);
      if (support?.support.kind !== "ground" || (support.support.height ?? 0) !== 0)
        unsupported(context, "the entry needs two plants on the level world floor");
    }
    if (context.carrier !== undefined || context.obstacles().length !== 0)
      unsupported(context, "the root excursion needs a clear level floor without a moving carrier");

    if (context.beneath?.some((part): boolean =>
      part.ends !== undefined || part.limits.length !== 0 || part.tracks.some(writesBearing),
    ))
      unsupported(context, "an underlying part changes the root, trunk or bearing legs of the linked walk");
  }

  const nominal: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
    leader.walk,
    ...(first.beneath ?? []),
  ]);
  const placed: IPlacedWalk = {
    subject: first.subject,
    motion: { ...nominal, end: leader.phases.end, interrupts: {} },
    offset: first.offset,
    entryTime: first.offset,
    end: first.offset + leader.phases.end,
  };
  const leaderAt: IAutoMovieMotionHumanPerformerReader = prepareReader(
    first,
    nominal,
    leader.phases.end,
  );
  const lagged: IAutoMovieMotionHumanPreparedPart = follower.walk === undefined
    ? prepareStepFollowWindow(withReader(second, first.subject, leaderAt), {
        anchor: "meeting.link",
        source: placed,
        partner: first.subject,
        start,
        delay: compliance.delay,
        holdEnd: end,
        actionEnd: follower.phases.end,
      })
    : prepareIndependentWalk({
        leader: first,
        follower: second,
        placed,
        walk: follower.walk,
        opening,
        release,
        start,
        end,
        delay: compliance.delay,
        followerEnd: follower.phases.end,
      });
  if (lagged.events.length === 0)
    unsupported(first, "both roles need a travelling gait with complete footfalls");
  const delayed: number = start + compliance.delay;
  const waitingFeet: readonly IAutoMovieMotionHumanPreparedContact[] =
    delayed === 0
      ? []
      : SIDES.map(
          (side): IAutoMovieMotionHumanPreparedContact => ({
            part: `${side}Foot`,
            kind: "plant",
            socket: "heel",
            support: { kind: "ground" },
            start: 0,
            end: delayed / follower.phases.end,
          }),
        );
  const followWalk: IAutoMovieMotionHumanPreparedPart = {
    ...lagged,
    tracks: lagged.tracks.map(
      (track): IAutoMovieMotionHumanPreparedTrack => ({
        ...track,
        start,
        end: Infinity,
      }),
    ),
    contacts: [...waitingFeet, ...lagged.contacts],
  };

  const spring: IAutoMovieMotionOscillator.IPairResponse =
    AutoMovieEngineMotionOscillator.preparePair({
      frequency: compliance.frequency,
      damping: compliance.damping,
      restOffset,
      first: {
        value: AutoMovieEngineVector3.horizontal(
          leaderAt.root(second.offset + start).position,
        ),
        rate: ZERO,
        mass: first.body.measure.mass,
      },
      second: {
        value: AutoMovieEngineVector3.horizontal(second.entry.posture.root),
        rate: ZERO,
        mass: second.body.measure.mass,
      },
    });
  const atStart: IAutoMovieMotionOscillator.IPairSample = spring.at(0);
  const elapsed: number = end - start;
  const spread: number = 1 / (4 * compliance.frequency);
  const count: number = Math.ceil(elapsed / spread);
  const events: readonly IAutoMovieMotionEvent[] = leader.walk.events.map(
    (event): IAutoMovieMotionEvent => ({
      ...event,
      time: event.time + first.offset - second.offset,
    }),
  );
  const landmarks: readonly number[] = [...new Set([
    0, elapsed,
    ...Array.from({ length: count - 1 }, (_entry, i): number => elapsed * (i + 1) / count),
    ...[...events, ...lagged.events].map(({ time }): number => time - start).filter((t): boolean => t > 0 && t < elapsed),
  ])].sort((a, b): number => a - b);
  function correction(t: number): IRootCorrection {
    const sample: IAutoMovieMotionOscillator.IPairSample = spring.at(t);
    return {
      first: AutoMovieEngineVector3.subtract(
        sample.first.value,
        atStart.first.value,
      ),
      second: AutoMovieEngineVector3.subtract(
        sample.second.value,
        atStart.second.value,
      ),
    };
  }
  function rootTracks(times: readonly number[]): readonly [
    IAutoMovieMotionHumanPreparedRoot,
    IAutoMovieMotionHumanPreparedRoot,
  ] {
    const values: readonly IRootCorrection[] = times.map(correction);
    function track(role: keyof IRootCorrection, from: number): IAutoMovieMotionHumanPreparedRoot {
      return prepareHumanRootTrack({
        start: from,
        end: Infinity,
        blend: "add",
        position: times.map(
          (time, i): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
            type: i === 0 || i === times.length - 1 ? "stop" : "pass",
            time: from + time,
            value: values[i]![role],
          }),
        ),
        rotation: [
          {
            type: "stop",
            time: from,
            value: AutoMovieEngineQuaternion.identity(),
          },
        ],
      });
    }
    return [track("first", opening), track("second", start)];
  }
  const times: readonly number[] = placeHumanKeys({
    times: landmarks,
    error(keys: readonly number[]): (t: number) => number {
      const [leaderRoot, followerRoot] = rootTracks(keys);
      const firstAt = prepareReadPreparedVector(leaderRoot.position);
      const secondAt = prepareReadPreparedVector(followerRoot.position);
      return (t: number): number => {
        const { first, second }: IRootCorrection = correction(t);
        return Math.max(
          AutoMovieEngineVector3.distance(firstAt(opening + t), first),
          AutoMovieEngineVector3.distance(secondAt(start + t), second),
        ) / AutoMovieEngineFilmTolerance.REFINEMENT;
      };
    },
  });
  const [leaderRoot, followerRoot] = rootTracks(times);
  certifyLegs(first, nominal, leaderRoot, leader.phases.end);
  certifyLegs(second, followWalk, followerRoot, follower.phases.end);
  const firstPart: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
    nominal,
    prepareHumanPart({ tracks: [leaderRoot] }),
  ]);
  const followerBase: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
    followWalk,
    ...(second.beneath ?? []),
    prepareHumanPart({ tracks: [followerRoot] }),
  ]);
  const linked: IAutoMovieMotionHumanActionContext = withReader(
    { ...second, beneath: [followerBase] },
    first.subject,
    prepareReader(first, firstPart, leader.phases.end),
  );
  const hold: IAutoMovieMotionHumanPreparedPart = prepareHumanMeetingLink(
    linked,
    {
      role: "lead",
      phases: follower.phases,
      partner: first.subject,
      holds: follower.holds,
      start: follower.start,
      end: follower.end,
    },
    events,
  );
  return {
    leader: {
      subject: first.subject,
      body: first.body,
      offset: first.offset,
      part: firstPart,
    },
    follower: {
      subject: second.subject,
      body: second.body,
      offset: second.offset,
      part: joinHumanParts([followerBase, hold]),
    },
  };
}

/** Admit each native gait on its own rig and align their footfalls. */
function prepareIndependentWalk(props: {
  leader: IAutoMovieMotionHumanActionContext;
  follower: IAutoMovieMotionHumanActionContext;
  placed: IPlacedWalk;
  walk: IAutoMovieMotionHumanPreparedPart;
  opening: number;
  release: number;
  start: number;
  end: number;
  delay: number;
  followerEnd: number;
}): IAutoMovieMotionHumanPreparedPart {
  const { leader, follower, placed, walk, opening, release, start, end, delay, followerEnd } = props;
  const headingGap: number = AutoMovieEngineQuaternion.angle(
    humanPostureHeading(leader.entry.posture),
    humanPostureHeading(follower.entry.posture),
  );
  if (headingGap > AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * AutoMovieEngineQuaternion.DEG2RAD)
    unsupported(follower, "the two native walks must advance in the same direction");
  const leading = prepareNativeStepFollow(leader, {
    anchor: "meeting.link.leader.walk",
    source: placed,
    start: opening,
    delay: 0,
    holdEnd: release,
    actionEnd: placed.motion.end,
  });
  const following = prepareNativeStepFollow(follower, {
    anchor: "meeting.link.follower.walk",
    start,
    delay,
    holdEnd: end,
    actionEnd: followerEnd,
    source: {
      subject: follower.subject,
      motion: { ...walk, end: followerEnd, interrupts: {} },
      offset: follower.offset,
      entryTime: follower.offset,
      end: follower.offset + followerEnd,
    },
  });
  const first = leading.events;
  const second = following.events;
  if (first.length !== second.length || first.some(({ name, time }, i): boolean => {
    const event = second[i]!;
    const expected: number = time - opening + start;
    // The native keys use different additions around their two clock origins.
    const roundoff: number = 4 * Number.EPSILON * Math.max(1, Math.abs(expected), Math.abs(opening));
    return name !== event.name || Math.abs(expected - event.time) > roundoff;
  }))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "follower.walk", value: follower.subject,
      reason: "the two native walks have different toe-off or heel-strike schedules",
      fix: "give the follower a complete native walk with the leader's step order and times relative to gait opening",
    });
  return following.place();
}

type IPlacedWalk = Pick<IAutoMovieMotionHumanPlacedAction, "subject" | "motion" | "offset" | "entryTime" | "end">;

/** Identify underlying parts that would supersede the admitted gait. */
function writesBearing(track: IAutoMovieMotionHumanPreparedTrack): boolean {
  function bearing(channel: AutoMovieMotionHumanChannel): boolean {
    return channel === "root" || channel === "trunk" || channel === "leftLeg" || channel === "rightLeg";
  }
  if (track.type === "root") return true;
  if (track.type === "limb") return track.limb === "leftLeg" || track.limb === "rightLeg";
  if (track.type === "posture") return track.channels.some(bearing);
  if (track.type === "joint" || track.type === "level") return bearing(motionHumanChannel(track.bone));
  return track.type === "aim" && track.chain.some(({ bone }): boolean => bearing(motionHumanChannel(bone)));
}

/** Read the paired leader's actual authored tracks while fitting the follower. */
function prepareReader(
  context: IAutoMovieMotionHumanActionContext,
  part: IAutoMovieMotionHumanPreparedPart,
  end: number,
): IAutoMovieMotionHumanPerformerReader {
  const read = prepareHumanBeneath({ ...context, beneath: [part] }, end);
  const assemble = prepareAssembleHumanPosture(context.body);
  function posture(film: number): IAutoMovieMotionHumanPosture {
    return read(film - context.offset);
  }
  return {
    body: context.body,
    posture,
    root(film: number): IAutoMovieMotionHumanActionContext.IRoot {
      const { root, yaw } = posture(film);
      return { position: root, yaw };
    },
    prepareBones(requested?: readonly AutoMovieHumanoidBone[]): (film: number) => IAutoMovieResolvedBones {
      const bones = preparePoseBones(context.body, requested);
      return (film: number): IAutoMovieResolvedBones =>
        bones(assemble(posture(film)).pose);
    },
  };
}

/** Bind the real paired leader in the follower's admission context. */
function withReader(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
  reader: IAutoMovieMotionHumanPerformerReader,
): IAutoMovieMotionHumanActionContext {
  return {
    ...context,
    performer: (name): IAutoMovieMotionHumanPerformerReader =>
      name === subject ? reader : context.performer(name),
  };
}

/** Bound hip-to-ankle distance on each world leg path after moving its root. */
function certifyLegs(
  context: IAutoMovieMotionHumanActionContext,
  base: IAutoMovieMotionHumanPreparedPart,
  offset: IAutoMovieMotionHumanPreparedRoot,
  end: number,
): void {
  let root: IAutoMovieMotionHumanPreparedRoot | undefined;
  const legs: Partial<Record<"leftLeg" | "rightLeg", IAutoMovieMotionHumanPreparedLimb>> = {};
  for (let i: number = base.tracks.length - 1; i >= 0; --i) {
    const track: IAutoMovieMotionHumanPreparedTrack = base.tracks[i]!;
    if (track.start !== offset.start) continue;
    if (track.type === "root") root ??= track;
    else if (track.type === "limb" && (track.limb === "leftLeg" || track.limb === "rightLeg"))
      legs[track.limb] ??= track;
    if (root !== undefined && legs.leftLeg !== undefined && legs.rightLeg !== undefined)
      break;
  }
  if (root === undefined)
    return unsupported(context, "the gait has no native root over the complete link");
  const rootAt = prepareReadPreparedVector(root.position);
  const offsetAt = prepareReadPreparedVector(offset.position);
  const poseAt = prepareHumanBeneath({ ...context, beneath: [base] }, end);
  const opening = poseAt(offset.start);
  const pose = prepareAssembleHumanPosture(context.body)(opening).pose;
  for (const side of SIDES) {
    const limb = `${side}Leg` as const;
    const joint = `${side}UpperLeg` as const;
    const track: IAutoMovieMotionHumanPreparedLimb | undefined = legs[limb];
    const chain = context.body.chains[limb];
    if (track === undefined || chain === undefined || track.pivot !== undefined)
      return unsupported(context, `the ${side} leg has no grounded native ankle path`);
    const hip = AutoMovieEngineVector3.subtract(
      preparePoseBones(context.body, [joint])(pose)[AutoMovieEngineBoneIndex[joint]]!.worldPosition,
      opening.root,
    );
    const ankleAt = prepareReadPreparedVector(track.position);
    const reach = AutoMovieEngineVector3.length(chain.lowerOffset) + AutoMovieEngineVector3.length(chain.effectorOffset);
    const admitted = reach + AutoMovieEngineFilmTolerance.SITE;
    const times = [...new Set([offset.start, end, ...root.position.times, ...track.position.times, ...offset.position.times])]
      .filter((t): boolean => t >= offset.start && t <= end).sort((a, b): number => a - b);
    const degree = Math.max(
      root.position.degree,
      offset.position.degree,
      track.position.degree,
    ) as IAutoMovieMotionHumanPreparedCurve["degree"];
    function relative(t: number): IAutoMovieVector3 {
      return AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(rootAt(t), offsetAt(t)),
          hip,
        ),
        ankleAt(t),
      );
    }
    for (let i = 1; i < times.length; ++i) {
      const start: number = times[i - 1]!;
      const until: number = times[i]!;
      // This is one polynomial span for all three curves. In its normalized
      // time, the relative vector lies in the convex hull of its controls.
      const samples: readonly IAutoMovieVector3[] = Array.from(
        { length: degree + 1 },
        (_unused, key): IAutoMovieVector3 =>
          relative(start + (until - start) * key / Math.max(1, degree)),
      );
      const curve: IAutoMovieMotionHumanPreparedCurve = {
        times: [0, 1],
        width: 3,
        degree,
        coefficients: (["x", "y", "z"] as const).flatMap((axis): number[] =>
          polynomialThroughReads(
            samples.map((point): number => point[axis]),
            1,
          ),
        ),
      };
      const controls = [0, 1, 2].map((axis) =>
        prepareBernsteinHumanSegment(curve, 0, axis),
      );
      function bound(from: number, to: number): number {
        const [x, y, z] = controls.map((read) => read(from, to));
        return Math.max(
          ...x!.map((value, key): number => Math.hypot(value, y![key]!, z![key]!)),
        );
      }
      const excursion: number = bound(0, 1);
      if (excursion <= admitted || Math.max(bound(0, 0.5), bound(0.5, 1)) <= admitted)
        continue;
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "restOffset",
        value: excursion,
        feasible: { kind: "range", minimum: 0, maximum: admitted, unit: "m" },
        reason: `the link cannot keep ${context.subject}'s ${side} ankle in reach from ${start} to ${until} action s`,
        fix: "reduce the spring's opening extension or shorten the walk's stride",
      });
    }
  }
}

/** Report why a performer cannot share this level-ground gait. */
function unsupported(context: IAutoMovieMotionHumanActionContext, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis: "pair",
    value: context.subject,
    reason,
    fix: "use a complete native straight walk on an open level world floor",
  });
}

/** The reciprocal horizontal displacement of both gait roots at one time. */
interface IRootCorrection {
  first: IAutoMovieVector3;
  second: IAutoMovieVector3;
}

const SIDES: readonly ["left", "right"] = ["left", "right"];
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
