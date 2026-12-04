import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanVariation,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../../internal/prepared-tracks/IHumanLimbKey";
import { joinHumanParts } from "../../internal/part-composition/joinHumanParts";
import { prepareHumanLimbTrack } from "../../internal/prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import * as humanFrameScope from "../../internal/reference-frames/humanFrameScope";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanMeetingBearing } from "./prepareHumanMeetingBearing";
import { prepareStepFollowWindow } from "../secondary-follow/prepareStepFollowWindow";

/**
 * Prepare one-way hand constraints or a staged segment bearing contact.
 *
 * Store each wrist relative to its site. Use the standard two-bone track to
 * carry that constant offset and read the current site at each sample.
 */
export function prepareHumanMeetingLink<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanMeeting.ILink<Instant>,
  partnerEvents: readonly IAutoMovieMotionEvent[] = [],
): IAutoMovieMotionHumanPreparedPart {
  const { body, subject }: IAutoMovieMotionHumanActionContext = context;
  const { phases, partner, holds }: IAutoMovieMotionHumanMeeting.ILink<Instant> =
    props;
  const start: number = phases.time(props.start);
  const end: number = props.end === undefined
    ? phases.end
    : phases.time(props.end);
  if (start < 0 || end <= start || end > phases.end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: { start, end },
      feasible: { kind: "range", minimum: 0, maximum: phases.end, unit: "s" },
      reason: "the link needs a positive window inside the action",
      fix: "give an end after the start and within the action",
    });
  if (holds.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "holds",
      value: 0,
      reason: "the link has no holds",
      fix: "give at least one hold on the partner",
    });
  if (partner === subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partner",
      value: partner,
      reason: "a link needs another performer",
      fix: "name a different performer as the partner",
    });
  if (props.compliance !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "compliance",
      value: props.compliance,
      reason: "spring compliance needs a base that can replan both performers' foot plants",
      fix: "prepare both roles with AutoMovieMotionHumanMeeting.prepareLinkPair",
    });
  const other: IAutoMovieMotionHumanPerformerReader = readPartner(
    context,
    partner,
  );
  const first: IAutoMovieMotionHumanMeeting.ILinkHold = holds[0]!;
  if (
    (first.effector.type === "elbow" || first.effector.type === "forearm" || first.effector.type === "chest") &&
    partnerEvents.length === 0
  )
    return prepareHumanMeetingBearing(context, props, first, first.effector, other, start, end);
  const follow: ILinkedFollow | undefined = props.role === "follow"
    ? prepareLinkedFollow(context, props, start, end)
    : undefined;
  const seen: Set<ILinkHand["bone"]> = new Set();
  const admitted: ILinkHand[] = holds.map(
    (hold: IAutoMovieMotionHumanMeeting.ILinkHold, index: number): ILinkHand => {
      const hand: ILinkHand = admitHand(context, other, partner, hold, index);
      if (seen.has(hand.bone))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `holds[${index}].effector`,
          value: hand.effector,
          reason: "a hand can keep one linked hold at a time",
          fix: "use a free hand for this hold or remove the duplicate",
        });
      seen.add(hand.bone);
      return hand;
    },
  );
  const margin: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "reach.margin" });
  const touch: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "contact.touch" });
  const { upperArm, forearm }: typeof body.measure = body.measure;
  // The cosine rule bounds extension at the default minimum elbow flexion.
  const reach: number = Math.sqrt(
    upperArm ** 2 + forearm ** 2 +
      2 * upperArm * forearm * Math.cos((margin.value * Math.PI) / 180),
  );
  const beneath: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(
      follow === undefined
        ? context
        : {
            ...context,
            beneath: [...(context.beneath ?? []), follow.part],
          },
      phases.end,
    );
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const times: readonly number[] = linkTimes(
    [...phases.events(), ...partnerEvents],
    context.beneath ?? [],
    follow,
    start,
    end,
  );
  const resolve: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    admitted.flatMap(
      ({ effector: { side }, bone }): AutoMovieHumanoidBone[] => [
        `${side}UpperArm`,
        `${side}LowerArm`,
        bone,
      ],
    ),
  );
  const receiving: (film: number) => IAutoMovieResolvedBones = other.prepareBones(
    [...new Set(admitted.map(({ surface }) => surface.bone))],
  );
  const sites: readonly ILinkSite[] = admitted.map(
    ({ surface }): ILinkSite => ({
      bone: AutoMovieEngineBoneIndex[surface.bone],
      place: humanFrameScope.prepareSurfaced(surface),
    }),
  );
  const keys: readonly ILinkKey[] = times.map((time: number): ILinkKey => {
    const posture: IAutoMovieMotionHumanPosture = beneath(time);
    const { pose }: ReturnType<typeof assemble> = assemble(posture);
    const partnerBones: IAutoMovieResolvedBones = receiving(
      context.offset + time,
    );
    return {
      time,
      posture,
      pose,
      bones: resolve(pose),
      frames: sites.map(({ bone, place }): IAutoMovieRigidTransform =>
        place(partnerBones[bone]!),
      ),
    };
  });
  return joinHumanParts([
    ...(follow === undefined ? [] : [follow.part]),
    prepareHumanPart({ defaults: [margin.use, touch.use] }),
    ...admitted.map((hand: ILinkHand, index: number): IAutoMovieMotionHumanPreparedPart => {
      const track: IAutoMovieMotionHumanPreparedLimb = fitHand(
        context, hand, keys, index, assemble, reach, touch.value,
        props.end === undefined ? Infinity : end,
      );
      const digits: readonly IAutoMovieMotionHumanPreparedTrack[] =
        hand.kind === "grip"
          ? AutoMovieMotionHumanHand.shape(context, {
              phases,
              side: hand.effector.side,
              shape: "fist",
              start: props.start,
              ...(props.end === undefined ? {} : { end: props.end }),
            }).tracks
          : [];
      const input: IAutoMovieMotionHumanPreparedInput = {
        name: hand.input,
        target: hand.target,
      };
      return prepareHumanPart({
        tracks: [track, ...digits],
        inputs: [input],
        contacts: [{
          part: hand.bone,
          kind: hand.kind,
          ...(hand.region === undefined ? {} : { region: hand.region }),
          start: start / phases.end,
          end: end / phases.end,
          support: { kind: "person", type: "region", subject: partner, region: hand.site },
          ...(hand.kind === "bear" ? { load: 0 } : {}),
        }],
      });
    }),
  ]);
}

const COMMAND: string = "AutoMovieMotionHumanMeeting.link";

/** Collect the hold boundaries and the phase and gait keys inside them. */
function linkTimes(
  phases: readonly IAutoMovieMotionEvent[],
  beneath: readonly IAutoMovieMotionHumanPreparedPart[],
  follow: ILinkedFollow | undefined,
  start: number,
  end: number,
): readonly number[] {
  const times: Set<number> = new Set([start, end]);
  function add(time: number): void {
    if (time > start && time < end) times.add(time);
  }
  for (const { time } of phases) add(time);
  for (const { events } of beneath)
    for (const { name, time } of events)
      if (/^(left|right)(ToeOff|HeelStrike)\d+$/.test(name)) add(time);
  if (follow !== undefined)
    for (const { time } of follow.part.events) {
      add(time - follow.delay);
      add(time);
    }
  return [...times].sort((a: number, b: number): number => a - b);
}

/** The lagged base and the offset between its events and the leader's. */
interface ILinkedFollow {
  part: IAutoMovieMotionHumanPreparedPart;
  delay: number;
}

/** Prepare the follower on a complete leader walk before fitting its hands. */
function prepareLinkedFollow<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanMeeting.ILink<Instant>,
  start: number,
  end: number,
): ILinkedFollow {
  if (props.anchor === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "role",
      value: props.role,
      feasible: { kind: "alternatives", values: ["lead"] },
      reason: "linked following needs an anchor with the leader's timed footfalls",
      fix: "supply the leader's placed walk or use lead for an independent travel base",
    });
  const response: IAutoMovieMotionHumanVariation.IReacted | undefined = props.delay === undefined
    ? AutoMovieMotionHumanVariation.reaction(context, {
        sense: "touch",
        stimulus: `meeting.link.${props.partner}.${props.anchor}`,
      })
    : undefined;
  const delay: number = AutoMovieMotionHumanRefusal.Bound.within(
    "delay",
    props.delay ?? response!.delay,
    0,
    Infinity,
    "s",
  );
  const part: IAutoMovieMotionHumanPreparedPart = prepareStepFollowWindow(
    context,
    {
      partner: props.partner,
      anchor: props.anchor,
      start,
      delay,
      holdEnd: end,
      actionEnd: props.phases.end,
    },
  );
  return {
    part: {
      ...part,
      tracks: part.tracks.map(
        (track: IAutoMovieMotionHumanPreparedTrack): IAutoMovieMotionHumanPreparedTrack =>
          ({ ...track, end: Infinity }),
      ),
      variations: [...part.variations, ...(response?.uses ?? [])],
    },
    delay,
  };
}

/** A hand, its rigid surface, and the receiving region it rides. */
interface ILinkHand {
  effector: Extract<IAutoMovieMotionHumanMeeting.ILinkHold["effector"], { type: "hand" }>;
  kind: IAutoMovieMotionHumanMeeting.ILinkHold["kind"];
  bone: "leftHand" | "rightHand";
  local: IAutoMovieVector3;
  region: AutoMovieHumanoidRegion | undefined;
  site: AutoMovieHumanoidRegion;
  surface: IAutoMovieHumanoidSurfaces.IFrame;
  target: IAutoMovieMotionFrameTargetSite;
  input: string;
  axis: string;
}

/** The actor's underlying pose and all receiving frames at one hold key. */
interface ILinkKey {
  time: number;
  posture: IAutoMovieMotionHumanPosture;
  pose: IAutoMoviePose;
  bones: IAutoMovieResolvedBones;
  frames: readonly IAutoMovieRigidTransform[];
}

/** The partner bone and fixed local frame of a receiving site. */
interface ILinkSite {
  bone: number;
  place: ReturnType<typeof humanFrameScope.prepareSurfaced>;
}

/** Resolve a named partner before planning the holds. */
function readPartner(
  context: IAutoMovieMotionHumanActionContext,
  partner: string,
): IAutoMovieMotionHumanPerformerReader {
  try {
    return context.performer(partner);
  } catch (error: unknown) {
    if (!(error instanceof Error)) throw error;
    if (error instanceof AutoMovieMotionHumanRefusal && error.kind !== "participant")
      throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partner",
      value: partner,
      reason: error.message,
      fix: "place the named partner before preparing the link",
    });
  }
}

/** Check the held and receiving surfaces are representable in a contact window. */
function admitHand(
  context: IAutoMovieMotionHumanActionContext,
  other: IAutoMovieMotionHumanPerformerReader,
  partner: string,
  hold: IAutoMovieMotionHumanMeeting.ILinkHold,
  index: number,
): ILinkHand {
  const { effector, on, kind }: IAutoMovieMotionHumanMeeting.ILinkHold = hold;
  const axis: string = `holds[${index}]`;
  if (effector.type !== "hand")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${axis}.effector`,
      value: effector,
      reason: "this link needs hand surfaces or one supported segment bearing hold",
      fix: "choose a hand or stage an elbow, forearm or sternum bearing hold",
    });
  const { side, surface = "palm" }: typeof effector = effector;
  const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
  const bone: ILinkHand["bone"] = `${side}Hand`;
  if (context.body.chains[`${side}Arm`] === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis,
      value: side,
      reason: `the performer lacks a complete ${side} arm chain`,
      fix: "choose the hand of a complete arm chain",
    });
  const held: string | undefined = context.entry.holds[side];
  if (held !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: `${axis}.effector`,
      value: held,
      reason: `the ${side} hand already holds ${held}`,
      fix: "free the hand before linking it to the partner",
    });
  const region: AutoMovieHumanoidRegion | undefined =
    surface === "palm" || surface === "handBack" || surface === "wrist"
      ? `${surface}${suffix}`
      : undefined;
  const local: IAutoMovieHumanoidSurfaces.IFrame | undefined =
    region !== undefined
      ? context.body.surfaces.regions[region]
      : surface === "grip" && kind === "grip"
        ? context.body.surfaces.sockets[`grip${suffix}`]
        : undefined;
  if (local?.bone !== bone)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${axis}.effector.surface`,
      value: surface,
      reason: "the hold needs a rigid surface on the hand bone that its contact kind can report",
      fix: "choose the palm, back of the hand, wrist, or a grip socket for a grip",
    });
  if (on.entity !== undefined && on.entity !== partner)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${axis}.on.entity`,
      value: on.entity,
      feasible: { kind: "alternatives", values: [partner] },
      reason: "the receiving region must belong to the link's partner",
      fix: "name the partner or omit the target entity",
    });
  const site: AutoMovieHumanoidRegion = on.site as AutoMovieHumanoidRegion;
  const regions: IAutoMovieHumanoidSurfaces.ISurfaces["regions"] =
    other.body.surfaces.regions;
  if (
    !Object.hasOwn(regions, site) ||
    other.body.rest[AutoMovieEngineBoneIndex[regions[site].bone]] === undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: `${axis}.on.site`,
      value: on.site,
      reason: `${partner} lacks that contact region`,
      fix: "choose a body region on the named partner",
    });
  return {
    effector,
    kind,
    bone,
    local: local.point,
    region,
    site,
    surface: regions[site],
    target: { ...on, entity: partner },
    input: `meeting.link.${side}.${partner}.${site}`,
    axis,
  };
}

/** Fit and verify the wrist at the boundaries and authored interior keys. */
function fitHand(
  context: IAutoMovieMotionHumanActionContext,
  hand: ILinkHand,
  keys: readonly ILinkKey[],
  site: number,
  assemble: ReturnType<typeof prepareAssembleHumanPosture>,
  reach: number,
  touch: number,
  end: number,
): IAutoMovieMotionHumanPreparedLimb {
  const { side }: ILinkHand["effector"] = hand.effector;
  const upper: number = AutoMovieEngineBoneIndex[`${side}UpperArm`];
  const lower: number = AutoMovieEngineBoneIndex[`${side}LowerArm`];
  const wrist: number = AutoMovieEngineBoneIndex[hand.bone];
  const first: ILinkKey = keys[0]!;
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(first.frames[site]!.rotation),
    first.bones[wrist]!.worldRotation,
  );
  const point: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineQuaternion.rotateVector(rotation, hand.local),
    -1,
  );
  const fitted: IHumanLimbKey[] = keys.map(
    ({ time, pose, frames, bones }: ILinkKey, index: number): IHumanLimbKey => {
      const frame: IAutoMovieRigidTransform = frames[site]!;
      const place: (point: IAutoMovieVector3) => IAutoMovieVector3 =
        AutoMovieEngineRigidTransform.preparePoint(frame);
      const distance: number = AutoMovieEngineVector3.distance(
        bones[upper]!.worldPosition,
        place(point),
      );
      if (distance > reach)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: hand.axis,
          value: distance,
          feasible: { kind: "range", minimum: 0, maximum: reach, unit: "m" },
          reason: `the ${side} wrist exceeds its reach margin at ${time} s`,
          fix: "bring the partner's region nearer the holding arm",
        });
      return {
        type: index === 0 || index === keys.length - 1 ? "stop" : "pass",
        time,
        pose,
        frame,
        goal: {
          point,
          rotation,
          bend: AutoMovieEngineRigidTransform.prepareLocalPoint(frame)(
            bones[lower]!.worldPosition,
          ),
          reach: "exact",
        },
      };
    },
  );
  let track: IAutoMovieMotionHumanPreparedLimb;
  try {
    track = prepareHumanLimbTrack({
      start: first.time,
      end,
      body: context.body,
      limb: `${side}Arm`,
      input: hand.input,
      keys: fitted,
      command: COMMAND,
      ...(context.work === undefined ? {} : { work: context.work }),
    });
  } catch (error: unknown) {
    if (!(error instanceof AutoMovieMotionHumanRefusal) || error.kind !== "reach")
      throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: hand.axis,
      value: error.value,
      feasible: error.feasible,
      reason: error.reason,
      fix: "move the partner's region within the holding arm's range",
    });
  }
  const lay: ReturnType<typeof prepareLayPreparedLimb> =
    prepareLayPreparedLimb(context.body, { ...track, source: 0 });
  const readHand: ReturnType<typeof preparePoseBones> =
    preparePoseBones(context.body, [hand.bone]);
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const { time, frames, posture } of keys) {
    const frame: IAutoMovieRigidTransform = frames[site]!;
    const input: IAutoMovieMotionFrameSample = {
      transform: frame,
      velocity: zero,
      angularVelocity: zero,
      acceleration: zero,
    };
    const bones: IAutoMovieResolvedBones =
      readHand(assemble(lay(time, [input], posture)).pose);
    const point: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(
      AutoMovieEngineRigidTransform.bone(bones[wrist]!),
    )(hand.local);
    const gap: number = AutoMovieEngineVector3.distance(point, frame.position);
    if (gap > touch)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: hand.axis,
        value: gap,
        feasible: { kind: "range", minimum: 0, maximum: touch, unit: "m" },
        reason: `the displayed ${side} hand misses the partner's region at ${time} s`,
        fix: "move the receiving region or turn the holding hand at entry",
      });
  }
  return track;
}
