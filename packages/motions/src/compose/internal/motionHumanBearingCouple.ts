import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionStack,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionCoupling,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanBearingDownLie,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedCouplingLoad,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanTurnHumanPosture,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionMeetingTiming,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadHumanStance } from "../../authoring/internal/readHumanStance";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import type { IHumanPlan } from "../prepared/IHumanPlan";
import { prepareHumanPlan } from "../prepared/prepareHumanPlan";
import { prepareBendLowerLower } from "./bendLowerLower";
import { composeMotionHumanAction } from "./composeMotionHumanAction";
import { prepareHumanChannelMerge } from "./prepareHumanChannelMerge";
import { prepareHumanSettle } from "./prepareHumanSettle";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareMixHumanPosture } from "../../posture/internal/mixHumanPosture";
import { turnHumanPosture } from "../../posture/internal/turnHumanPosture";
import { prepareHumanArmAnglesAngles } from "./AutoMovieMotionHumanArmAngles";
import { humanArmCarryCarried } from "./humanArmCarryCarried";
import { humanHandShape } from "./humanHandShape";
import { humanCarriedCouplingCoupleCouple } from "./humanCarriedCouplingCoupleCouple";
import type { IHumanCarriedCouplingCoupleKeyed } from "./IHumanCarriedCouplingCoupleKeyed";
import type { IHumanCarriedCouplingCoupleRoles } from "./IHumanCarriedCouplingCoupleRoles";
import { prepareHumanCarriedCouplingLoadLean } from "./humanCarriedCouplingLoadLean";
import { prepareHumanCarriedCouplingPoseBones } from "./humanCarriedCouplingPoseBones";
import { humanCarriedCouplingPoseHolds } from "./humanCarriedCouplingPoseHolds";
import { prepareHumanCarriedCouplingPoseKey } from "./humanCarriedCouplingPoseKey";
import { prepareHumanCarriedCouplingPoseStance } from "./humanCarriedCouplingPoseStance";
import { prepareHumanCarriedCouplingPoseStood } from "./humanCarriedCouplingPoseStood";
import { prepareHumanCarriedCouplingPosePosture } from "./prepareHumanCarriedCouplingPosePosture";
import type { IHumanCarriedCouplingSeatSeat } from "./IHumanCarriedCouplingSeatSeat";
import { prepareHumanCarriedGrip } from "./HumanCarriedGrip";
import { prepareHumanCarriedLeanTipped } from "./humanCarriedLeanTipped";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import { prepareHumanHandGoal } from "../../posture/internal/HumanHandTarget";
import { humanFrameHeading } from "../../posture/internal/humanFrameHeading";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";

/*
 * One role of a body borne on others, the body of
 * `AutoMovieMotionHumanBearing.couple`.
 *
 * The group is solved once through the performance's meeting record, whose key
 * names the coupling's key and the whole cast, so whichever role plans first,
 * every role reads one coupling (`humanCarriedCouplingCoupleCouple`). The
 * role's motion is planned once on it and read by the second. The borne part
 * rides the first bearer's resting bone at the key offset, read live
 * at every second; a bearer's part lays each holding palm on its held region in
 * that bone's frame, shapes the hand, and for a lone bearer takes the key
 * stance and tips by the pair's balance.
 * Parameter context: The occurrence's context.
 * Parameter props: The role, the performers, the keys, the extra load and the
 * window.
 * Returns: The role's part.
 * As `AutoMovieMotionHumanBearing.couple` refuses.
 */
export function motionHumanBearingCouple<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBearing.ICouple<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { role, partners } = props;
  const own: string | undefined =
    role === "bearer"
      ? partners.bearer
      : role === "borne"
        ? partners.borne
        : partners.second;
  if (own !== context.subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `partners.${role}`,
      value: own ?? null,
      feasible: { kind: "alternatives", values: [context.subject] },
      reason: `this law performs the ${role}, but the ${role} named is ${own === undefined ? "nobody" : `"${own}"`}`,
      fix: `name this performer as the ${role}`,
    });
  if ((partners.second === undefined) !== (props.secondKey === undefined))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: partners.second === undefined ? "partners.second" : "secondKey",
      value: partners.second ?? null,
      reason:
        partners.second === undefined
          ? "a second key is given but no second helper"
          : "a second helper is named but no key on it",
      fix: "give a second helper and its key together, or neither",
    });
  clasps(props.key, "bearer", partners.second !== undefined, "key");
  if (props.secondKey !== undefined)
    clasps(props.secondKey, "second", true, "secondKey");
  rested(props.key, "key");
  if (props.secondKey !== undefined) rested(props.secondKey, "secondKey");
  // A hand seat places its locked palms at the hands' carrying reach, the
  // elbow raised by the carrying flexion every carry shares.
  const elbow: IAutoMovieMotionHumanDefault.INumbered | undefined =
    seated(props.key).length > 0 ||
    (props.secondKey !== undefined && seated(props.secondKey).length > 0)
      ? AutoMovieMotionHumanDefaults.number(context, { key: "carry.elbow" })
      : undefined;

  // The window: the hands leave at `reach`, hold from `from` to `to`, and are
  // back at `back`.
  const reach: Instant = props.reach ?? props.start;
  const back: Instant = props.back ?? props.end;
  const at: IWindow = {
    reach: props.phases.time(reach),
    start: props.phases.time(props.start),
    end: props.phases.time(props.end),
    back: props.phases.time(back),
  };
  ordered(at);

  // Every role reads one coupling: the first role planned solves it.
  const cast: readonly ICast[] = [
    { role: "bearer", subject: partners.bearer },
    { role: "borne", subject: partners.borne },
    ...(partners.second === undefined
      ? []
      : [{ role: "second", subject: partners.second } as const]),
  ];
  const others: readonly ICast[] = cast.filter(
    (other: ICast): boolean => other.role !== role,
  );
  function prepareMember(
    member: CastRole,
    subject: string | undefined,
  ): IMember | undefined {
    if (subject === undefined) return undefined;
    if (member === role) return { body: context.body };
    const read: IAutoMovieMotionHumanPerformerReader = reader(
      context,
      member,
      subject,
    );
    return { body: read.body, reader: read };
  }
  const members: IMembers = {
    bearer: prepareMember("bearer", partners.bearer)!,
    borne: prepareMember("borne", partners.borne)!,
    second: prepareMember("second", partners.second),
  };
  const coupling: IAutoMovieMotionCoupling | undefined = solved(() =>
    context.meeting(
      kind(props, cast, elbow?.value ?? 0),
      role,
      others,
    ),
  ).coupling;
  if (coupling === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partners",
      value: partners,
      reason: "the bearing meeting is not solid, so no body rests on another",
      fix: "place every named performer in the scene at the action's start",
    });

  const duration: number = props.phases.end;
  const made: ICoupled =
    role === "borne"
      ? borne(context, props, coupling, at, duration, members)
      : bearer(
          context,
          props,
          coupling,
          at,
          duration,
          prepareWeight(props, at, duration),
          members,
        );
  return prepareHumanPlan(
    elbow === undefined
      ? made.plan
      : { ...made.plan, defaults: [...(made.plan.defaults ?? []), elbow.use] },
    { name: "couple", channels: made.channels, start: at.reach, end: at.back },
  );
}

/*
 * Prepare how far a bearer's hands are in their hold at a second.
 */
function prepareWeight(
  props: IAutoMovieMotionHumanBearing.ICouple<string>,
  at: IWindow,
  duration: number,
): (t: number) => number {
  const { phases, start: from, end: to } = props;
  const reach: string = props.reach ?? from;
  const back: string = props.back ?? to;
  const held: (t: number) => boolean = prepareHeld(at, duration);
  const returns: boolean = at.back > at.end;
  const taking: (t: number) => number = phases.ratio(reach, from);
  const giving: (t: number) => number = phases.ratio(to, back);
  return (t: number): number =>
    !held(t)
      ? 0
      : t < at.start
        ? taking(t)
        : t < at.end || !returns
          ? 1
          : 1 - giving(t);
}

/*
 * Prepare whether a second is the window's, whose end is the action's own last
 * instant where it lasts as long.
 */
function prepareHeld(at: IWindow, duration: number): (t: number) => boolean {
  const start: number = at.reach;
  const end: number = at.back < duration ? at.back : Infinity;
  return (t: number): boolean => start <= t && t < end;
}

/*
 * The borne role's part: the whole body on its bearers over the hold.
 */
function borne(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBearing.ICouple<string>,
  coupling: IAutoMovieMotionCoupling,
  at: IWindow,
  duration: number,
  members: IMembers,
): ICoupled {
  const carried: (
    bearers: Readonly<Record<string, IAutoMovieMotionHumanCarriedCouplingPose.IBearer>>,
  ) => IAutoMovieMotionHumanPosture = prepareHumanCarriedCouplingPosePosture(
    context.body,
    coupling,
    row(props.key),
  );
  // Each bearer is read only at the bones the coupling names on it: the
  // first bearer's anchor and every region a borne hand clings to.
  // The reader takes a bone named twice once.
  function prepareShown(
    role: "bearer" | "second",
    member: IMember | undefined,
  ): Shown | undefined {
    const read: IAutoMovieMotionHumanPerformerReader | undefined =
      member?.reader;
    if (member === undefined || read === undefined) return undefined;
    const body: IAutoMovieMotionHumanBody = member.body;
    const requested: readonly AutoMovieHumanoidBone[] = [
      ...(role === coupling.bearer ? [coupling.anchor] : []),
      ...coupling.contacts
        .filter(
          (contact: IAutoMovieMotionCoupling.IContact): boolean =>
            contact.kind === "grip" && contact.on.role === role,
        )
        .map(
          (contact: IAutoMovieMotionCoupling.IContact): AutoMovieHumanoidBone =>
            body.surfaces.regions[contact.on.region].bone,
        ),
    ];
    return (
      t: number,
    ): IAutoMovieMotionHumanCarriedCouplingPose.IBearer => ({
      body,
      bones: read.bones(t, requested),
    });
  }
  const first: IAutoMovieMotionHumanPerformerReader = members.bearer.reader!;
  const bearer: Shown = prepareShown("bearer", members.bearer)!;
  const second: Shown | undefined = prepareShown("second", members.second);
  const began: number = context.offset;
  // The ride at a second: the key pose on the bearers' displayed bones.
  function ridden(t: number): IAutoMovieMotionHumanPosture {
    const film: number = began + t;
    return carried({
      bearer: bearer(film),
      ...(second === undefined ? {} : { second: second(film) }),
    });
  }
  const contacts: IAutoMovieMotionHumanContactWindow[] = coupling.contacts.map(
    (
      contact: IAutoMovieMotionCoupling.IContact,
    ): IAutoMovieMotionHumanContactWindow => ({
      part: contact.part,
      kind: contact.kind,
      region: contact.region,
      start: at.start / duration,
      end: at.end / duration,
      load: contact.load,
      support:
        contact.on.role === GROUND
          ? { kind: "ground" }
          : {
              kind: "person",
              subject: subjectOf(
                props.partners,
                contact.on.role as CastRole,
              ),
              region: contact.on.region,
            },
    }),
  );
  const down: Posture | undefined =
    at.back > at.end
      ? prepareDown(context, props, at, first, ridden)
      : undefined;
  const lift: ILift | undefined =
    at.reach < at.start
      ? prepareLift(context, props, coupling, at, first, ridden)
      : undefined;
  const held: (t: number) => boolean = prepareHeld(at, duration);
  const stance: Posture = prepareReadHumanStance(context);
  return {
    channels: ALL,
    plan: {
      duration,
      events: [],
      contacts,
      posture: (t: number): IAutoMovieMotionHumanPosture =>
        !held(t)
          ? stance(t)
          : down !== undefined && t >= at.end
            ? down(t)
            : lift !== undefined && t < at.start
              ? lift.posture(t)
              : ridden(t),
      ...(lift === undefined ? {} : { defaults: [lift.use] }),
      // A body laid on the floor ends the act lying, so the next action
      // enters from the floor.
      ...(at.back > at.end && props.down?.type === "lie"
        ? { base: { kind: "lying" } }
        : {}),
    },
  };
}

/*
 * The set-down: the body leaves the ride at `to` and settles into its own entry
 * posture, standing on the floor straight below where it rode, in the bearer's
 * root frame, so a bearer still walking puts it down where it has brought it.
 * The ride's movement after `to` fades out as the stand fades in.
 */
function prepareDown(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBearing.ICouple<string>,
  at: IWindow,
  bearer: IAutoMovieMotionHumanPerformerReader,
  ridden: Posture,
): Posture {
  const { phases, end: to }: typeof props = props;
  const back: string = props.back ?? to;
  const leaving: IAutoMovieMotionHumanPosture = ridden(at.end);
  const bearerRoot: IAutoMovieMotionHumanActionContext.IRoot =
    bearer.root(context.offset + at.end);
  const enteredRoot: IAutoMovieMotionHumanActionContext.IRoot =
    bearer.root(context.offset);
  const unyaw: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    humanFrameTurn(bearerRoot.yaw),
  );
  const below: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    unyaw,
    AutoMovieEngineVector3.subtract(
      turnHumanPosture(leaving).position,
      bearerRoot.position,
    ),
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  // The floor the person entered on, in the bearer's root frame at `to`.
  const floor: number = entry.root.y - bearerRoot.position.y;
  const way: IAutoMovieMotionHumanBearing.ICoupleDown = props.down ?? {
    type: "stand",
  };
  const ground: IAutoMovieMotionFrameTarget = {
    type: "root",
    entity: props.partners.bearer,
  };
  // Standing: the person's own entry posture, as entered beside the
  // bearer. Lying: the body at rest laid on the floor along the heading it
  // rode, its root a half chest depth up on its back or front and a half
  // shoulder width up on a side.
  const lying: boolean = way.type === "lie";
  const side: IAutoMovieMotionHumanBearingDownLie["side"] =
    way.type === "lie" ? (way.side ?? "supine") : undefined;
  const target: IAutoMovieMotionHumanPosture = lying
    ? {
        root: {
          x: below.x,
          y:
            floor +
            (side === "left" || side === "right"
              ? context.body.measure.shoulderHalfWidth
              : context.body.measure.chestDepth / 2),
          z: below.z,
        },
        yaw:
          humanFrameHeading(turnHumanPosture(leaving).rotation) -
          bearerRoot.yaw,
        pitch: side === "prone" ? 90 : side === "supine" ? -90 : 0,
        roll: side === "left" ? -90 : side === "right" ? 90 : 0,
        joints: {},
        limbs: {},
      }
    : {
        root: {
          x: below.x,
          y: floor,
          z: below.z,
        },
        ...humanPostureHeadingAngles(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(
              humanFrameTurn(enteredRoot.yaw),
            ),
            turnHumanPosture(entry).rotation,
          ),
        ),
        joints: entry.joints,
        limbs: {},
        ...(entry.digits === undefined ? {} : { digits: entry.digits }),
      };
  return prepareHumanSettle(context, {
    posture: target,
    frame: ground,
    // A lowering brings the hips down to the floor's height at the
    // window's middle, while the trunk is still half upright, so the
    // body slides down the bearer's thigh and the head reaches the floor
    // last (Clinical Skills 3.7; UCSF catch-and-glide).
    via: lying
      ? [
          {
            type: "offset",
            of: ground,
            transform: { position: target.root, rotation: IDENTITY },
          } satisfies IAutoMovieMotionFrameTarget,
        ]
      : [],
    before: ridden,
    start: at.end,
    end: at.back,
    ratio: phases.ratio(to, back),
  });
}

/*
 * The lift: the body settles from its entry onto the ride it holds at `from`,
 * expressed in the first bearer's resting bone and read live, so it meets a
 * moving bearer exactly there. Its root first rises to a point `lift.height`
 * above where it will ride, then crosses onto the bearer, so it goes over the
 * bearer, never through.
 */
function prepareLift(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBearing.ICouple<string>,
  coupling: IAutoMovieMotionCoupling,
  at: IWindow,
  bearer: IAutoMovieMotionHumanPerformerReader,
  ridden: Posture,
): ILift {
  const { phases, start: from }: typeof props = props;
  const reach: string = props.reach ?? from;
  const landing: IAutoMovieMotionHumanPosture = ridden(at.start);
  const anchor: IAutoMovieResolvedBone = bearer
    .bones(context.offset + at.start)[AutoMovieEngineBoneIndex[coupling.anchor]]!;
  const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    anchor.worldRotation,
  );
  const placed: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
    turnHumanPosture(landing);
  const root: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    unturn,
    AutoMovieEngineVector3.subtract(placed.position, anchor.worldPosition),
  );
  const target: IAutoMovieMotionHumanPosture = {
    root,
    ...humanPostureHeadingAngles(
      AutoMovieEngineQuaternion.multiply(unturn, placed.rotation),
    ),
    joints: landing.joints,
    limbs: placed.limbs,
    ...(landing.digits === undefined ? {} : { digits: landing.digits }),
  };
  const rise: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "lift.height" });
  // The lift leaves the floor: the entry's planted feet go with the body from
  // the lift's first instant, instead of staying on the floor while the root
  // rises and crosses onto the bearer (`footloose`).
  const lifting: IAutoMovieMotionHumanPosture = footloose(
    context.body,
    context.entry.posture,
    context.entry.pose,
  );
  const resting: IAutoMovieMotionFrameTarget = {
    type: "link",
    entity: props.partners.bearer,
    link: coupling.anchor,
  };
  return {
    use: rise.use,
    posture: prepareHumanSettle(context, {
      posture: target,
      frame: resting,
      via: [
        {
          type: "offset",
          of: {
            type: "offset",
            of: resting,
            transform: { position: root, rotation: IDENTITY },
          },
          transform: {
            position: { x: 0, y: rise.value, z: 0 },
            rotation: IDENTITY,
          },
          axes: "world",
        },
      ],
      before: (): IAutoMovieMotionHumanPosture => lifting,
      start: at.reach,
      end: at.start,
      ratio: phases.ratio(reach, from),
    }),
  };
}

/*
 * A posture whose planted feet go with the body: each leg's world goal (its
 * point, bend and rotation) re-expressed in the pelvis's frame as the pose
 * places it (`on: "hips"`), so it lies where it was while the pelvis stays and
 * rides the pelvis once it moves, as a ridden body's goals ride its frame
 * (`carryHumanPosture`); it no longer bears on the floor (`planted`). A goal
 * already attached to a bone is kept as it is.
 * Parameter body: The body.
 * Parameter posture: The posture.
 * Parameter pose: Its resolved pose, which places the pelvis.
 * Returns: The posture with its legs riding the pelvis.
 */
function footloose(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  pose: IAutoMoviePose,
): IAutoMovieMotionHumanPosture {
  const { unturn, local }: ILocal = prepareLocal(
    preparePoseBones(body, ["hips"])(pose)[AutoMovieEngineBoneIndex.hips]!,
  );
  function loosed(
    goal: IAutoMovieHumanLimbGoal | undefined,
  ): IAutoMovieHumanLimbGoal | undefined {
    if (goal === undefined || goal.on !== undefined) return goal;
    const { planted: _planted, ...kept }: IAutoMovieHumanLimbGoal = goal;
    return {
      ...kept,
      on: "hips",
      point: local(goal.point),
      bend: local(goal.bend),
      ...(goal.rotation === undefined
        ? {}
        : {
            rotation: AutoMovieEngineQuaternion.multiply(unturn, goal.rotation),
          }),
    };
  }
  const leftLeg: IAutoMovieHumanLimbGoal | undefined = loosed(
    posture.limbs.leftLeg,
  );
  const rightLeg: IAutoMovieHumanLimbGoal | undefined = loosed(
    posture.limbs.rightLeg,
  );
  return {
    ...posture,
    limbs: {
      ...posture.limbs,
      ...(leftLeg === undefined ? {} : { leftLeg }),
      ...(rightLeg === undefined ? {} : { rightLeg }),
    },
  };
}

/*
 * Prepare the places of a bone's own frame.
 */
function prepareLocal(bone: IAutoMovieResolvedBone): ILocal {
  const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    bone.worldRotation,
  );
  return {
    unturn,
    local: (point: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(
        unturn,
        AutoMovieEngineVector3.subtract(point, bone.worldPosition),
      ),
  };
}

/*
 * A bearer's part: each holding palm on its held region in the anchor bone's
 * frame, the hold's hand shape, and for a lone bearer the key stance tipped by
 * the pair's balance.
 */
function bearer(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBearing.ICouple<string>,
  coupling: IAutoMovieMotionCoupling,
  at: IWindow,
  duration: number,
  weight: (t: number) => number,
  members: IMembers,
): ICoupled {
  const body: IAutoMovieMotionHumanBody = context.body;
  const key: IAutoMovieMotionHumanBearing.ICoupleKey =
    props.role === "second" ? props.secondKey! : props.key;
  const own: IAutoMovieMotionHumanCarried.IRow = row(key);
  const coupled: IAutoMovieMotionHumanCarriedCouplingPose.IHoldsResult =
    humanCarriedCouplingPoseHolds(
      members.borne.body,
      coupling,
      own,
      props.role,
    );
  // A lone bearer carries the body on its own stance; two helpers keep
  // theirs, since the body rides the first and a tip of either would carry
  // the other's contacts off it.
  const lone: boolean = coupling.bearers === undefined;
  const stance: IAutoMovieMotionCoupling.IStance =
    lone && props.role === "bearer"
      ? coupling.key.stance
      : { incline: 0, depth: 0 };
  const gripStance: IAutoMovieMotionHumanPosture =
    prepareHumanCarriedCouplingPoseStance(body)(stance);
  const anchorIndex: number = AutoMovieEngineBoneIndex[coupled.anchor];
  const anchorBones: ReturnType<typeof prepareHumanCarriedCouplingPoseBones> =
    prepareHumanCarriedCouplingPoseBones(body, coupled.anchor, [
      coupled.anchor,
    ]);
  // A hand clasped on the other bearer holds the place that bearer's region
  // has at the key, carried into this bearer's anchor frame through the
  // coupling's frame of the second bearer. Both bearers are upright there,
  // and the clasp is fixed in the frames they keep, so neither reads the
  // other live and the two plans stay in order.
  //
  // A clasp or an own grip that closes under a borne region (`at`) goes to
  // that region's place on the key instead, palm up beneath it: both hands of
  // a clasp meet there, a meeting point the key fixes for both bearers.
  const frame: IAutoMovieMotionCoupling.IBearerFrame | undefined =
    coupling.bearers?.second;
  function beneath(region: AutoMovieHumanoidRegion): IAutoMovieMotionHumanCarriedCouplingPose.IHold {
    const borne: IAutoMovieMotionHumanBody = members.borne.body;
    const keyed: IAutoMovieMotionHumanPosture =
      prepareHumanCarriedCouplingPoseKey(row(props.key))(coupling.key.legs);
    const surface: Surface = borne.surfaces.regions[region];
    const placed: IAutoMovieMotionHumanCarriedCouplingPose.IHold =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
        surface,
      )(
        preparePoseBones(borne)(prepareResolveHumanPosture(borne)(keyed).pose)[
          AutoMovieEngineBoneIndex[surface.bone]
        ]!,
      );
    // The key's region in the first bearer's anchor frame, and the world's
    // down there with that bearer in its key stance.
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      coupling.key.position,
      AutoMovieEngineQuaternion.rotateVector(
        coupling.key.rotation,
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(humanPostureHeading(keyed)),
          placed.point,
        ),
      ),
    );
    const down: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(
        prepareHumanCarriedCouplingPoseStood(members.bearer.body)(
          coupling.bearers === undefined
            ? coupling.key.stance
            : { incline: 0, depth: 0 },
        )[AutoMovieEngineBoneIndex[coupling.anchor]]!.worldRotation,
      ),
      { x: 0, y: -1, z: 0 },
    );
    if (props.role !== "second" || frame === undefined)
      return { point, normal: down };
    const undo: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      frame.rotation,
    );
    return {
      point: AutoMovieEngineQuaternion.rotateVector(
        undo,
        AutoMovieEngineVector3.subtract(point, frame.position),
      ),
      normal: AutoMovieEngineQuaternion.rotateVector(undo, down),
    };
  }
  // A region's place in the frame of its bearer's anchor, that bearer in the
  // stance.
  function anchoredPlace(
    on: IAutoMovieMotionHumanBody,
    bent: IAutoMovieMotionCoupling.IStance,
    anchor: AutoMovieHumanoidBone,
    region: AutoMovieHumanoidRegion,
  ): IAutoMovieMotionHumanCarriedCouplingPose.IHold {
    const bones: IAutoMovieResolvedBones =
      prepareHumanCarriedCouplingPoseStood(on)(bent);
    const surface: Surface = on.surfaces.regions[region];
    const place: IAutoMovieMotionHumanCarriedCouplingPose.IHold =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
        surface,
      )(bones[AutoMovieEngineBoneIndex[surface.bone]]!);
    const { unturn, local }: ILocal = prepareLocal(
      bones[AutoMovieEngineBoneIndex[anchor]]!,
    );
    return {
      point: local(place.point),
      normal: AutoMovieEngineQuaternion.rotateVector(unturn, place.normal),
    };
  }
  function clasp(
    grip: IAutoMovieMotionHumanBearing.ICoupleGrip | undefined,
  ): IAutoMovieMotionHumanCarriedCouplingPose.IHold | null {
    if (grip === undefined || grip.type === "borne") return null;
    if (grip.at !== undefined) return beneath(grip.at);
    // The own region where it lies with the bearer in its stance.
    if (grip.type === "own")
      return anchoredPlace(body, stance, coupled.anchor, grip.region);
    if (frame === undefined) return null;
    const { point, normal }: IAutoMovieMotionHumanCarriedCouplingPose.IHold =
      anchoredPlace(
        (grip.role === "bearer" ? members.bearer : members.second!).body,
        { incline: 0, depth: 0 },
        grip.role === "bearer" ? coupling.anchor : frame.anchor,
        grip.region,
      );
    if (grip.role === "second")
      return {
        point: AutoMovieEngineVector3.add(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, point),
        ),
        normal: AutoMovieEngineQuaternion.rotateVector(frame.rotation, normal),
      };
    const undo: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      frame.rotation,
    );
    return {
      point: AutoMovieEngineQuaternion.rotateVector(
        undo,
        AutoMovieEngineVector3.subtract(point, frame.position),
      ),
      normal: AutoMovieEngineQuaternion.rotateVector(undo, normal),
    };
  }
  const primitives: IAutoMovieMotionHumanPrimitive[] = [];
  function prepareHand({ side, hold, held, freeOther, grip }: IHand): void {
    const part: "leftHand" | "rightHand" =
      side === "left" ? "leftHand" : "rightHand";
    const region: AutoMovieHumanoidRegion =
      side === "left" ? "palmLeft" : "palmRight";
    const clasped: IAutoMovieMotionHumanCarriedCouplingPose.IHold | null =
      held === null ? clasp(grip) : null;
    const local: IAutoMovieMotionHumanCarriedCouplingPose.IHold | null =
      held ?? clasped;
    if (hold === null || local === null) return;
    const tangent: IAutoMovieVector3 | undefined =
      held === null
        ? undefined
        : prepareHumanCarriedGrip(
            body,
            side,
            coupled.anchor,
            hold,
            freeOther,
          )(gripStance, held);
    const palm: ReturnType<typeof prepareHumanHandGoal> =
      prepareHumanHandGoal(body, side, {
        bend:
          clasped !== null || local.forward !== undefined ? "front" : "hang",
        ...(hold.shape === undefined ? {} : { shape: hold.shape }),
      });
    const arm: IAutoMovieMotionHumanPrimitive = humanArmCarryCarried(
      {
        body,
        side,
        start: at.reach,
        end: at.back,
        rest: prepareHumanArmAnglesAngles(side)(context.entry.pose),
        goal: (
          posture: IAutoMovieMotionHumanPosture,
          _t: number,
        ): IAutoMovieHumanLimbGoal => {
          // The palm, not the wrist, lies on the held region, facing it, in
          // the frame of the bone the borne body rides, so a layer that tips
          // the bearer after this part carries the hand with the body.
          const anchor: IAutoMovieResolvedBone =
            anchorBones(posture)[anchorIndex]!;
          const { unturn, local: toBone }: ILocal = prepareLocal(anchor);
          const world: IAutoMovieHumanLimbGoal = palm(
            posture,
            {
              point: AutoMovieEngineVector3.add(
                anchor.worldPosition,
                AutoMovieEngineQuaternion.rotateVector(
                  anchor.worldRotation,
                  local.point,
                ),
              ),
              normal: AutoMovieEngineQuaternion.rotateVector(
                anchor.worldRotation,
                local.normal,
              ),
            },
            tangent === undefined
              ? undefined
              : AutoMovieEngineQuaternion.rotateVector(
                  anchor.worldRotation,
                  tangent,
                ),
          );
          return {
            ...world,
            point: toBone(world.point),
            bend: toBone(world.bend),
            ...(world.rotation === undefined
              ? {}
              : {
                  rotation: AutoMovieEngineQuaternion.multiply(
                    unturn,
                    world.rotation,
                  ),
                }),
            on: coupled.anchor,
            ...(held === null ? {} : { clearanceOn: held.clearance }),
          };
        },
        weight,
      },
    );
    // The palm grips the borne region over the hold, bearing nothing itself:
    // its share is the borne side's contact.
    primitives.push({
      ...arm,
      contacts: [
        ...(arm.contacts ?? []),
        // A clasp grips the other bearer's region over the hold, and that
        // bearer's own clasp declares the same contact from its side; an own
        // grip is a self grip window on the bearer's other arm.
        ...(grip === undefined || grip.type === "borne"
          ? []
          : [
              {
                part,
                kind: "grip",
                start: at.start / duration,
                end: at.end / duration,
                load: 0,
                support: {
                  kind: "person",
                  subject:
                    grip.type === "own"
                      ? context.subject
                      : subjectOf(props.partners, grip.role),
                  region: grip.region,
                },
              } satisfies IAutoMovieMotionHumanContactWindow,
            ]),
        ...coupling.contacts
          .filter(
            (contact: IAutoMovieMotionCoupling.IContact): boolean =>
              contact.kind === "bear" &&
              contact.on.role === props.role &&
              contact.on.region === region,
          )
          .map(
            (
              contact: IAutoMovieMotionCoupling.IContact,
            ): IAutoMovieMotionHumanContactWindow => ({
              part,
              kind: "grip",
              start: at.start / duration,
              end: at.end / duration,
              load: 0,
              support: {
                kind: "person",
                subject: props.partners.borne,
                region: contact.region,
              },
            }),
          ),
      ],
    });
    if (hold.shape !== undefined)
      primitives.push(
        humanHandShape({
          side,
          shape: hold.shape,
          start: at.reach,
          end: at.back,
          weight,
        }),
      );
  }
  prepareHand({
    side: "left",
    hold: own.holds[0] ?? null,
    held: coupled.places[0] ?? null,
    freeOther: coupled.places[1] === null,
    grip: key.holds[0]?.grips,
  });
  prepareHand({
    side: "right",
    hold: own.holds[1] ?? null,
    held: coupled.places[1] ?? null,
    freeOther: coupled.places[0] === null,
    grip: key.holds[1]?.grips,
  });
  const channels: readonly AutoMovieMotionHumanChannel[] = primitives.flatMap(
    (
      primitive: IAutoMovieMotionHumanPrimitive,
    ): readonly AutoMovieMotionHumanChannel[] => primitive.channels,
  );
  const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: {
      end: duration,
      events: [],
      contacts: [],
      posture: prepareReadHumanStance(context),
    },
    clock: props.phases.clock,
    primitives,
  });
  composed.prepare?.();
  const plan: IHumanPlan = {
    end: duration,
    events: [],
    contacts: composed.contacts,
    posture: (t: number): IAutoMovieMotionHumanPosture => composed.posture(t),
  };
  if (
    !lone ||
    props.role !== "bearer" ||
    context.carrier !== undefined ||
    at.back <= at.reach
  )
    return { channels, plan };
  // The lone bearer takes the key stance (its trunk inclined and its knees
  // lowered) and tips about its feet by the pair's balance as its hands take
  // the body, which rides it and so tips with it.
  const tip: IAutoMovieMotionHumanCarriedCouplingLoad.ILeanResult =
    prepareHumanCarriedCouplingLoadLean(body, coupling)(props.role);
  const upright: boolean = stance.incline === 0 && stance.depth === 0;
  const bend: ReturnType<typeof prepareBendLowerLower> | undefined = upright
    ? undefined
    : prepareBendLowerLower(body, "squat");
  const lean: ReturnType<typeof prepareHumanCarriedLeanTipped> =
    prepareHumanCarriedLeanTipped(tip.pitch, tip.roll);
  function tipped(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture {
    return lean(
      bend === undefined ||
        posture.limbs.leftLeg === undefined ||
        posture.limbs.rightLeg === undefined
        ? posture
        : bend(posture, stance.incline, stance.depth, 0),
    );
  }
  const tipping: (t: number) => number =
    AutoMovieEngineMotionStack.prepareWeight({
      start: at.reach,
      end: at.back,
      rise: at.start - at.reach,
      fall: at.back - at.end,
      peak: 1,
    });
  const merge: (
    base: IAutoMovieMotionHumanPosture,
    written: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture = prepareHumanChannelMerge(STANCE);
  return {
    channels: [...STANCE, ...channels],
    plan: {
      ...plan,
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture = plan.posture(t);
        const weight: number = tipping(t);
        return weight === 0
          ? posture
          : merge(
              posture,
              prepareMixHumanPosture(posture, tipped(posture))(weight),
            );
      },
    },
  };
}

/*
 * The meeting kind of a coupling: its roles and the solve of its key, named by
 * the key so two couplings of one cast never share a record.
 */
function kind(
  props: IAutoMovieMotionHumanBearing.ICouple<string>,
  cast: readonly ICast[],
  elbow: number,
): IAutoMovieMotionMeetingKind {
  return {
    name: `bearing:${props.key.rests ?? "seat"}-on-${props.key.on ?? "hands"}:${digest(
      JSON.stringify([
        props.key,
        props.secondKey ?? null,
        props.extra ?? 0,
        elbow,
      ]),
    )}`,
    roles: cast.map(({ role }: ICast): CastRole => role),
    contacts: {},
    timing: (): IAutoMovieMotionMeetingTiming => ({
      ready: 0,
      stroke: 0,
      relax: 0,
    }),
    couple: (roles: readonly IAutoMovieMotionMeetingRole[]) => {
      // The roles' names resolved once, where they enter.
      let bearer: IAutoMovieMotionMeetingRole | undefined;
      let borne: IAutoMovieMotionMeetingRole | undefined;
      let second: IAutoMovieMotionMeetingRole | undefined;
      for (const r of roles)
        if (r.name === "bearer") bearer ??= r;
        else if (r.name === "borne") borne ??= r;
        else if (r.name === "second") second ??= r;
      return humanCarriedCouplingCoupleCouple(
        ROLES,
        bearer!.body,
        borne!.body,
        keyed(props.key, elbow),
        props.extra ?? 0,
        second === undefined || props.secondKey === undefined
          ? undefined
          : { body: second.body, keyed: keyed(props.secondKey, elbow) },
      );
    },
  };
}

/*
 * A key as the solver's input: its row, its described grip then its nearer
 * ones, whether it rests on the floor, and the hands locked under a borne
 * region, on which a hand seat rests.
 */
function keyed(
  key: IAutoMovieMotionHumanBearing.ICoupleKey,
  elbow: number,
): IHumanCarriedCouplingCoupleKeyed {
  const seats: IHumanCarriedCouplingSeatSeat[] = seated(key);
  return {
    row: row(key),
    ...(seats.length === 0
      ? {}
      : { seats, elbow, onHands: key.rests === undefined }),
    // A hand clasped on the other bearer holds no borne region, so the
    // solver neither fits it nor gives it a share.
    grips: [
      [borneGrip(key.holds[0]), borneGrip(key.holds[1])],
      ...(key.nearer ?? []),
    ],
    ground: key.ground ?? false,
  };
}

/*
 * A key as the coupling's row.
 */
function row(
  key: IAutoMovieMotionHumanBearing.ICoupleKey,
): IAutoMovieMotionHumanCarried.IRow {
  function hold(h: IAutoMovieMotionHumanBearing.ICoupleHold | null): IAutoMovieMotionHumanCarried.IHold | null { return h === null
      ? null
      : {
          region: h.place.region,
          offset: h.place.offset,
          ...(h.fingers === undefined ? {} : { fingers: h.fingers }),
          ...(h.shape === undefined ? {} : { shape: h.shape }),
        }; }
  // A hand seat's resting regions are its first lock's, never read.
  const first: AutoMovieHumanoidRegion = seated(key)[0]?.at ?? "seat";
  return {
    mine: key.rests ?? first,
    theirs: key.on ?? SEAT_ON,
    turn: key.turn,
    pitch: key.pitch,
    legs: key.legs,
    ...(key.straddles === undefined ? {} : { straddles: key.straddles }),
    ...(key.arms === undefined ? {} : { arms: key.arms }),
    clings: key.clings,
    holds: [hold(key.holds[0]), hold(key.holds[1])],
    ...(key.rise === undefined ? {} : { rise: key.rise }),
  };
}

/*
 * Another role's performer, refused on the role's axis when absent.
 */
function reader(
  context: IAutoMovieMotionHumanActionContext,
  role: CastRole,
  subject: string,
): IAutoMovieMotionHumanPerformerReader {
  try {
    return context.performer(subject);
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: `partners.${role}`,
      value: subject,
      feasible: error.feasible ?? null,
      reason: error.reason,
      fix: error.fix,
    });
  }
}

/*
 * The solver's refusals on the props' axes: its `carry` (no grip of the key in
 * reach) is the key's holds, its `mass` (a negative or unbalanceable load) the
 * extra load.
 */
function solved<T>(solve: () => T): T {
  try {
    return solve();
  } catch (error) {
    if (
      !(error instanceof AutoMovieMotionHumanRefusal) ||
      (error.axis !== "carry" && error.axis !== "mass")
    )
      throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: error.kind,
      axis: error.axis === "carry" ? "key.holds" : "extra",
      value: error.value,
      feasible: error.feasible ?? null,
      reason: error.reason,
      fix: error.fix,
    });
  }
}

/*
 * Refuse a hand clasped on its own bearer, or on another bearer when there is
 * none, and a hand gripping its own wrist.
 */
function clasps(
  key: IAutoMovieMotionHumanBearing.ICoupleKey,
  own: "bearer" | "second",
  paired: boolean,
  axis: string,
): void {
  key.holds.forEach(
    (
      hold: IAutoMovieMotionHumanBearing.ICoupleHold | null,
      i: number,
    ): void => {
      if (hold === null) return;
      if (hold.grips.type === "own") {
        const wrist: AutoMovieHumanoidRegion =
          i === 0 ? "wristLeft" : "wristRight";
        if (hold.grips.region === wrist)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `${axis}.holds[${i}].grips.region`,
            value: hold.grips.region,
            feasible: {
              kind: "alternatives",
              values: [i === 0 ? "wristRight" : "wristLeft"],
            },
            reason: `the ${i === 0 ? "left" : "right"} hand would grip its own wrist`,
            fix: "grip the other arm's wrist or forearm",
          });
        return;
      }
      if (hold.grips.type !== "bearer") return;
      if (paired && hold.grips.role !== own) return;
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `${axis}.holds[${i}].grips`,
        value: hold.grips,
        feasible: paired
          ? {
              kind: "alternatives",
              values: [own === "bearer" ? "second" : "bearer"],
            }
          : null,
        reason: paired
          ? `the ${own}'s hand would clasp the ${own}'s own ${hold.grips.region}`
          : `a hand clasps another bearer's ${hold.grips.region}, but no second bearer is named`,
        fix: paired
          ? "clasp a region of the other bearer"
          : "name a second helper, or hold a region of the borne body",
      });
    },
  );
}

/*
 * The borne region a hold grips, or null for a free hand or a clasp on the
 * other bearer.
 */
function borneGrip(
  hold: IAutoMovieMotionHumanBearing.ICoupleHold | null,
): AutoMovieHumanoidRegion | null {
  return hold !== null && hold.grips.type === "borne"
    ? hold.grips.region
    : null;
}

/*
 * Refuse a window whose instants fall out of order.
 */
function ordered(at: IWindow): void {
  // Each pair of instants with the axis it is refused on, its value there,
  // and whether the later may equal the earlier.
  const pairs: readonly IOrder[] = [
    {
      axis: "reach",
      value: at.reach,
      before: { name: "reach", t: at.reach },
      after: { name: "from", t: at.start },
      equal: true,
    },
    {
      axis: "to",
      value: at.end,
      before: { name: "from", t: at.start },
      after: { name: "to", t: at.end },
      equal: false,
    },
    {
      axis: "back",
      value: at.back,
      before: { name: "to", t: at.end },
      after: { name: "back", t: at.back },
      equal: true,
    },
  ];
  for (const { axis, value, before, after, equal } of pairs)
    if (equal ? !(after.t >= before.t) : !(after.t > before.t))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis,
        value,
        feasible: {
          kind: "range",
          minimum: axis === "reach" ? null : before.t,
          maximum: axis === "reach" ? at.start : null,
          unit: "s",
        },
        reason: `the ${after.name} instant at ${after.t} s falls before the ${before.name} instant at ${before.t} s`,
        fix: "name the window's instants in the order reach, from, to, back",
      });
}

/*
 * Two of the window's instants that must come in order.
 */
interface IOrder {
  axis: "reach" | "to" | "back";
  value: number;
  before: IInstant;
  after: IInstant;
  equal: boolean;
}

/*
 * A window's instant by its authored name.
 */
interface IInstant {
  name: string;
  t: number;
}

/*
 * A 32-bit FNV-1a digest of a text as eight lowercase hex digits.
 */
function digest(text: string): string {
  let hash: number = 0x811c9dc5;
  for (let i: number = 0; i < text.length; ++i) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/*
 * A body's posture at a second.
 */
type Posture = (t: number) => IAutoMovieMotionHumanPosture;

/*
 * The hold's window, action seconds: the hands leave at `reach`, hold from
 * `start` to `end`, and are back at `back`.
 */
interface IWindow {
  reach: number;
  start: number;
  end: number;
  back: number;
}

/*
 * A role of the cast and the performer who plays it.
 */
interface ICast {
  role: CastRole;
  subject: string;
}

/*
 * A member of the cast: its body, and how another role reads it.
 */
interface IMember {
  body: IAutoMovieMotionHumanBody;
  reader?: IAutoMovieMotionHumanPerformerReader;
}

/*
 * The cast's members.
 */
interface IMembers {
  bearer: IMember;
  borne: IMember;
  second: IMember | undefined;
}

/*
 * A bearer as the borne body reads it at a film second.
 */
type Shown = (t: number) => IAutoMovieMotionHumanCarriedCouplingPose.IBearer;

/*
 * A bone's frame: its turn undone and a world point in it.
 */
interface ILocal {
  unturn: IAutoMovieQuaternion;
  local: (point: IAutoMovieVector3) => IAutoMovieVector3;
}

/*
 * A region of a body's surfaces.
 */
type Surface =
  IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion];

/*
 * A bearer's hand: its hold, the borne region it grips where it grips one,
 * whether the other hand grips none, and what the key says it grips.
 */
interface IHand {
  side: AutoMovieHumanSide;
  hold: IAutoMovieMotionHumanCarried.IHold | null;
  held: IAutoMovieMotionHumanCarriedCouplingPose.IGrip | null;
  freeOther: boolean;
  grip: IAutoMovieMotionHumanBearing.ICoupleGrip | undefined;
}

/*
 * The performer a role names.
 */
function subjectOf(
  partners: IAutoMovieMotionHumanBearing.ICouplePartners,
  role: CastRole,
): string {
  return role === "bearer"
    ? partners.bearer
    : role === "borne"
      ? partners.borne
      : partners.second!;
}

/*
 * A role's motion and the channels it writes over its base.
 */
interface ICoupled {
  plan: IHumanPlan;
  channels: readonly AutoMovieMotionHumanChannel[];
}

/*
 * The borne body's lift and the default it read.
 */
interface ILift {
  posture: Posture;
  use: IAutoMovieMotionHumanDefault.IUse;
}

/*
 * The channels a lone bearer's stance writes.
 */
const STANCE: readonly AutoMovieMotionHumanChannel[] = [
  "root",
  "trunk",
  "leftLeg",
  "rightLeg",
];

/*
 * A role of the coupling's cast.
 */
type CastRole = IAutoMovieMotionHumanBearing.CoupleRole;

/*
 * The coupling's role names for the solver; the floor bears a drag's lowest
 * region.
 */
const GROUND: string = "ground";
const ROLES: IHumanCarriedCouplingCoupleRoles = {
  BEARER: "bearer",
  BORNE: "borne",
  GROUND,
  SECOND: "second",
};

/*
 * Every channel: the borne body is written whole.
 */
const ALL: readonly AutoMovieMotionHumanChannel[] = [
  "root",
  "trunk",
  "head",
  "leftLeg",
  "rightLeg",
  "leftHand",
  "rightHand",
  "leftArm",
  "rightArm",
];

/*
 * The identity rotation.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/*
 * The hands of a key locked under a borne region: each clasp or own grip that
 * names where it closes.
 */
function seated(
  key: IAutoMovieMotionHumanBearing.ICoupleKey,
): IHumanCarriedCouplingSeatSeat[] {
  function seat(
    hand: AutoMovieHumanSide,
    hold: IAutoMovieMotionHumanBearing.ICoupleHold | null,
  ): IHumanCarriedCouplingSeatSeat[] {
    return hold === null ||
      hold.grips.type === "borne" ||
      hold.grips.at === undefined
      ? []
      : [{ hand, at: hold.grips.at }];
  }
  return [...seat("left", key.holds[0]), ...seat("right", key.holds[1])];
}

/*
 * Refuse a key that rests the body on no bearer region and on no locked hand.
 */
function rested(
  key: IAutoMovieMotionHumanBearing.ICoupleKey,
  axis: string,
): void {
  if (
    (key.rests === undefined || key.on === undefined) &&
    seated(key).length === 0
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${axis}.rests`,
      value: key.rests ?? null,
      reason:
        "the key names no region the body rests on and no hand locked under it",
      fix: "name the resting regions, or lock a hand under a borne region with `at`",
    });
}

/*
 * The bearer region a hand seat's row names, never read.
 */
const SEAT_ON: AutoMovieHumanoidRegion = "sternum";
