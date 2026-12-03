import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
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

import type { IHumanLimbKey } from "../../compose/prepared/IHumanLimbKey";
import { joinHumanParts } from "../../compose/prepared/joinHumanParts";
import { prepareHumanLimbTrack } from "../../compose/prepared/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareLayPreparedLimb } from "../../perform/internal/layPreparedLimb";
import { prepareAssembleHumanPosture } from "../../posture/internal/assembleHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { AutoMovieMotionHumanDefaults } from "../AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanHand } from "../AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanVariation } from "../AutoMovieMotionHumanVariation";
import { humanFrameScope } from "./humanFrameScope";
import { prepareHumanBeneath } from "./prepareHumanBeneath";
import { prepareStepFollowWindow } from "./prepareStepFollow";

const COMMAND: string = "AutoMovieMotionHumanMeeting.link";

/**
 * Prepare one-way hand constraints on a partner's displayed region frames.
 *
 * Store each wrist relative to its site. Use the standard two-bone track to
 * carry that constant offset and read the current site at each sample.
 */
export function prepareHumanMeetingLink<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanMeeting.ILink<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { body, subject }: IAutoMovieMotionHumanActionContext = context;
  const { phases, partner, holds }: IAutoMovieMotionHumanMeeting.ILink<Instant> =
    props;
  const start: number = phases.time(props.start);
  const end: number = props.end === undefined ? phases.end : phases.time(props.end);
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
  const other: IAutoMovieMotionHumanPerformerReader = readPartner(context, partner);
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
      follow === undefined ? context : {
        ...context,
        beneath: [...(context.beneath ?? []), follow.part],
      },
      phases.end,
    );
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const footfalls: readonly number[] = follow === undefined
    ? []
    : follow.part.events.flatMap(({ time }): number[] => [time - follow.delay, time]);
  const times: readonly number[] = [
    ...new Set([
      start,
      ...[
        ...phases.events().map(({ time }): number => time),
        ...footfalls,
      ].filter((time: number): boolean => time > start && time < end),
      end,
    ]),
  ].sort((a: number, b: number): number => a - b);
  const keys: readonly ILinkKey[] = times.map((time: number): ILinkKey => {
    const posture: IAutoMovieMotionHumanPosture = beneath(time);
    return { time, posture, pose: assemble(posture).pose };
  });
  const reader: ReturnType<typeof humanFrameScope.performer> =
    humanFrameScope.performer(partner, other);
  return joinHumanParts([
    ...(follow === undefined ? [] : [follow.part]),
    prepareHumanPart({ defaults: [margin.use, touch.use] }),
    ...admitted.map((hand: ILinkHand): IAutoMovieMotionHumanPreparedPart => {
      const at: (film: number) => IAutoMovieRigidTransform = reader.site(hand.target.site);
      const track: IAutoMovieMotionHumanPreparedLimb = fitHand(
        context, hand, keys, at, assemble, reach, touch.value,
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
  if (props.compliance !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "compliance",
      value: props.compliance,
      reason: "spring compliance needs a base that can replan both performers' foot plants",
      fix: "give a footfall delay with the straight-walk follower",
    });
  const response: IAutoMovieMotionHumanVariation.IReacted | undefined = props.delay === undefined
    ? AutoMovieMotionHumanVariation.reaction(context, {
        sense: "touch",
        stimulus: `meeting.link.${props.partner}.${props.anchor}`,
      })
    : undefined;
  const delay: number = AutoMovieMotionHumanRefusal.Bound.within(
    "delay", props.delay ?? response!.delay, 0, Infinity, "s",
  );
  const part: IAutoMovieMotionHumanPreparedPart = prepareStepFollowWindow(context, {
    partner: props.partner,
    anchor: props.anchor,
    start,
    delay,
    holdEnd: end,
    actionEnd: props.phases.end,
  });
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
  target: IAutoMovieMotionFrameTargetSite;
  input: string;
  axis: string;
}

/** The underlying pose at a window boundary. */
interface ILinkKey {
  time: number;
  posture: IAutoMovieMotionHumanPosture;
  pose: IAutoMoviePose;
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
      reason: "linked holds currently constrain hand surfaces",
      fix: "choose a hand effector",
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
  at: (film: number) => IAutoMovieRigidTransform,
  assemble: ReturnType<typeof prepareAssembleHumanPosture>,
  reach: number,
  touch: number,
  end: number,
): IAutoMovieMotionHumanPreparedLimb {
  const { side }: ILinkHand["effector"] = hand.effector;
  const upper: number = AutoMovieEngineBoneIndex[`${side}UpperArm`];
  const lower: number = AutoMovieEngineBoneIndex[`${side}LowerArm`];
  const wrist: number = AutoMovieEngineBoneIndex[hand.bone];
  const resolve: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body, [`${side}UpperArm`, `${side}LowerArm`, hand.bone],
  );
  const bounds: ILinkBoundary[] = keys.map((key: ILinkKey): ILinkBoundary => ({
    ...key,
    frame: at(context.offset + key.time),
    bones: resolve(key.pose),
  }));
  const first: ILinkBoundary = bounds[0]!;
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(first.frame.rotation),
    first.bones[wrist]!.worldRotation,
  );
  const point: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineQuaternion.rotateVector(rotation, hand.local),
    -1,
  );
  const fitted: IHumanLimbKey[] = bounds.map(
    ({ time, pose, frame, bones }: ILinkBoundary, index: number): IHumanLimbKey => {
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
        type: index === 0 || index === bounds.length - 1 ? "stop" : "pass",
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
  for (const { time, frame, posture } of bounds) {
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

/** The boundary poses and the site's live frame at those seconds. */
interface ILinkBoundary extends ILinkKey {
  frame: IAutoMovieRigidTransform;
  bones: IAutoMovieResolvedBones;
}
