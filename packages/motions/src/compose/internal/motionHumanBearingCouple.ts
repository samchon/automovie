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

import { readHumanStance } from "../../authoring/internal/readHumanStance";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import type { IHumanPlan } from "../prepared/IHumanPlan";
import { prepareHumanPlan } from "../prepared/prepareHumanPlan";
import { bendLowerLower } from "./bendLowerLower";
import { composeMotionHumanAction } from "./composeMotionHumanAction";
import { prepareHumanChannelMerge } from "./prepareHumanChannelMerge";
import { prepareHumanSettle } from "./prepareHumanSettle";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { mixHumanPosture } from "../../posture/internal/mixHumanPosture";
import { turnHumanPosture } from "../../posture/internal/turnHumanPosture";
import { humanArmAnglesAngles } from "./AutoMovieMotionHumanArmAngles";
import { humanArmCarryCarried } from "./humanArmCarryCarried";
import { humanHandShape } from "./humanHandShape";
import { humanCarriedCouplingCoupleCouple } from "./humanCarriedCouplingCoupleCouple";
import type { IHumanCarriedCouplingCoupleKeyed } from "./IHumanCarriedCouplingCoupleKeyed";
import type { IHumanCarriedCouplingCoupleRoles } from "./IHumanCarriedCouplingCoupleRoles";
import { humanCarriedCouplingLoadLean } from "./humanCarriedCouplingLoadLean";
import { humanCarriedCouplingPoseBones } from "./humanCarriedCouplingPoseBones";
import { humanCarriedCouplingPoseHolds } from "./humanCarriedCouplingPoseHolds";
import { humanCarriedCouplingPoseKey } from "./humanCarriedCouplingPoseKey";
import { humanCarriedCouplingPoseStance } from "./humanCarriedCouplingPoseStance";
import { humanCarriedCouplingPoseStood } from "./humanCarriedCouplingPoseStood";
import { prepareHumanCarriedCouplingPosePosture } from "./prepareHumanCarriedCouplingPosePosture";
import type { IHumanCarriedCouplingSeatSeat } from "./IHumanCarriedCouplingSeatSeat";
import { humanCarriedGrip } from "./HumanCarriedGrip";
import { humanCarriedLeanTipped } from "./humanCarriedLeanTipped";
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
  const own: string | undefined = partners[role];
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
  const reach: Instant = props.reach ?? props.from;
  const back: Instant = props.back ?? props.to;
  const at: Record<"reach" | "from" | "to" | "back", number> = {
    reach: props.phases.at(reach),
    from: props.phases.at(props.from),
    to: props.phases.at(props.to),
    back: props.phases.at(back),
  };
  ordered(at);

  // Every role reads one coupling: the first role planned solves it.
  const cast: readonly CastRole[] = partners.second === undefined ? PAIR : TRIO;
  const readers: Partial<
    Record<CastRole, IAutoMovieMotionHumanPerformerReader>
  > = {};
  for (const r of cast)
    if (r !== role) readers[r] = reader(context, r, partners[r]!);
  function bodyOf(r: CastRole): IAutoMovieMotionHumanBody { return r === role ? context.body : readers[r]!.body; }
  const coupling: IAutoMovieMotionCoupling | undefined = solved(() =>
    context.meeting(
      kind(props, cast, elbow?.value ?? 0),
      role,
      cast
        .filter((r: CastRole): boolean => r !== role)
        .map((r: CastRole) => ({ role: r, subject: partners[r]! })),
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

  const duration: number = props.phases.duration;
  function weight(seconds: number): number { return seconds < at.reach || seconds > at.back
      ? 0
      : seconds < at.from
        ? props.phases.share(reach, props.from, seconds)
        : seconds <= at.to
          ? 1
          : at.back > at.to
            ? 1 - props.phases.share(props.to, back, seconds)
            : 1; }
  const made: ICoupled =
    role === "borne"
      ? borne(context, props, coupling, at, duration, readers, bodyOf)
      : bearer(context, props, coupling, at, duration, weight, bodyOf);
  return prepareHumanPlan(
    elbow === undefined
      ? made.plan
      : { ...made.plan, defaults: [...(made.plan.defaults ?? []), elbow.use] },
    { name: "couple", channels: made.channels, from: at.reach, to: at.back },
  );
}

/*
 * The borne role's part: the whole body on its bearers over the hold.
 */
function borne(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBearing.ICouple<string>,
  coupling: IAutoMovieMotionCoupling,
  at: Record<"reach" | "from" | "to" | "back", number>,
  duration: number,
  readers: Partial<Record<CastRole, IAutoMovieMotionHumanPerformerReader>>,
  bodyOf: (r: CastRole) => IAutoMovieMotionHumanBody,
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
  function demanded(r: CastRole): readonly AutoMovieHumanoidBone[] {
    const set: AutoMovieHumanoidBone[] = [];
    if (r === coupling.bearer && !set.includes(coupling.anchor)) set.push(coupling.anchor);
    for (const contact of coupling.contacts)
      if (contact.kind === "grip" && contact.on.role === r)
        set.push(bodyOf(r).surfaces.regions[contact.on.region].bone);
    return set.filter(
      (bone: AutoMovieHumanoidBone, i: number): boolean =>
        set.indexOf(bone) === i,
    );
  }
  const bearers: readonly CastRole[] = (["bearer", "second"] as const).filter(
    (r: CastRole): boolean => readers[r] !== undefined,
  );
  const sets: Partial<Record<CastRole, readonly AutoMovieHumanoidBone[]>> = {};
  for (const r of bearers) sets[r] = demanded(r);
  // The ride at a second: the key pose on the bearers' displayed bones.
  function ridden(seconds: number): IAutoMovieMotionHumanPosture {
    const shown: Record<string, IAutoMovieMotionHumanCarriedCouplingPose.IBearer> =
      {};
    for (const r of bearers)
      shown[r] = {
        body: readers[r]!.body,
        bones: readers[r]!.bones(context.start + seconds, sets[r]),
      };
    return carried(shown);
  }
  const contacts: IAutoMovieMotionHumanContactWindow[] = coupling.contacts.map(
    (
      contact: IAutoMovieMotionCoupling.IContact,
    ): IAutoMovieMotionHumanContactWindow => ({
      part: contact.part,
      kind: contact.kind,
      region: contact.region,
      from: at.from / duration,
      to: at.to / duration,
      load: contact.load,
      support:
        contact.on.role === GROUND
          ? { kind: "ground" }
          : {
              kind: "person",
              subject: props.partners[contact.on.role as CastRole]!,
              region: contact.on.region,
            },
    }),
  );
  const down: Posture | undefined =
    at.back > at.to
      ? prepareDown(context, props, at, readers.bearer!, ridden)
      : undefined;
  const lift: ILift | undefined =
    at.reach < at.from
      ? prepareLift(context, props, coupling, at, readers.bearer!, ridden)
      : undefined;
  return {
    channels: ALL,
    plan: {
      duration,
      events: [],
      contacts,
      posture: (seconds: number): IAutoMovieMotionHumanPosture =>
        seconds < at.reach || seconds > at.back
          ? readHumanStance(context, seconds)
          : down !== undefined && seconds >= at.to
            ? down(seconds)
            : lift !== undefined && seconds < at.from
              ? lift.posture(seconds)
              : ridden(seconds),
      ...(lift === undefined ? {} : { defaults: [lift.use] }),
      // A body laid on the floor ends the act lying, so the next action
      // enters from the floor.
      ...(at.back > at.to && props.down?.type === "lie"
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
  at: Record<"reach" | "from" | "to" | "back", number>,
  bearer: IAutoMovieMotionHumanPerformerReader,
  ridden: Posture,
): Posture {
  const leaving: IAutoMovieMotionHumanPosture = ridden(at.to);
  const bearerRoot: IAutoMovieMotionHumanActionContext.IRoot =
    bearer.root(context.start + at.to);
  const enteredRoot: IAutoMovieMotionHumanActionContext.IRoot =
    bearer.root(context.start);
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
    from: at.to,
    to: at.back,
    share: (seconds: number): number =>
      props.phases.share(props.to, props.back ?? props.to, seconds),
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
  at: Record<"reach" | "from" | "to" | "back", number>,
  bearer: IAutoMovieMotionHumanPerformerReader,
  ridden: Posture,
): ILift {
  const landing: IAutoMovieMotionHumanPosture = ridden(at.from);
  const anchor: IAutoMovieResolvedBone = bearer
    .bones(context.start + at.from)[AutoMovieEngineBoneIndex[coupling.anchor]]!;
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
      from: at.reach,
      to: at.from,
      share: (seconds: number): number =>
        props.phases.share(props.reach ?? props.from, props.from, seconds),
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
  const hips: IAutoMovieResolvedBone = poseBones(
    body,
    pose,
    ["hips"],
  )[AutoMovieEngineBoneIndex.hips]!;
  const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hips.worldRotation,
  );
  function local(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      unturn,
      AutoMovieEngineVector3.subtract(point, hips.worldPosition),
    );
  }
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  for (const leg of ["leftLeg", "rightLeg"] as const) {
    const goal: IAutoMovieHumanLimbGoal | undefined = limbs[leg];
    if (goal === undefined || goal.on !== undefined) continue;
    const { planted: _planted, ...kept }: IAutoMovieHumanLimbGoal = goal;
    limbs[leg] = {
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
  return { ...posture, limbs };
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
  at: Record<"reach" | "from" | "to" | "back", number>,
  duration: number,
  weight: (seconds: number) => number,
  bodyOf: (r: CastRole) => IAutoMovieMotionHumanBody,
): ICoupled {
  const body: IAutoMovieMotionHumanBody = context.body;
  const key: IAutoMovieMotionHumanBearing.ICoupleKey =
    props.role === "second" ? props.secondKey! : props.key;
  const own: IAutoMovieMotionHumanCarried.IRow = row(key);
  const coupled: IAutoMovieMotionHumanCarriedCouplingPose.IHoldsResult =
    humanCarriedCouplingPoseHolds(bodyOf("borne"), coupling, own, props.role);
  // A lone bearer carries the body on its own stance; two helpers keep
  // theirs, since the body rides the first and a tip of either would carry
  // the other's contacts off it.
  const lone: boolean = coupling.bearers === undefined;
  const stance: IAutoMovieMotionCoupling.IStance =
    lone && props.role === "bearer"
      ? coupling.key.stance
      : { incline: 0, depth: 0 };
  const gripStance: IAutoMovieMotionHumanPosture =
    humanCarriedCouplingPoseStance(body, stance);
  const anchorBones: readonly AutoMovieHumanoidBone[] = [
    coupled.anchor,
  ];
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
    coupling.bearers?.["second"];
  function beneath(region: AutoMovieHumanoidRegion): IAutoMovieMotionHumanCarriedCouplingPose.IHold {
    const borne: IAutoMovieMotionHumanBody = bodyOf("borne");
    const keyed: IAutoMovieMotionHumanPosture = humanCarriedCouplingPoseKey(
      row(props.key),
      coupling.key.legs,
    );
    const surface: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
      borne.surfaces.regions[region];
    const placed: IAutoMovieMotionHumanCarriedCouplingPose.IHold =
      AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
        surface,
        poseBones(borne, resolveHumanPosture(borne, keyed).pose)[AutoMovieEngineBoneIndex[surface.bone]]!,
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
        humanCarriedCouplingPoseStood(
          bodyOf("bearer"),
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
  function clasp(index: number): IAutoMovieMotionHumanCarriedCouplingPose.IHold | null {
    const grip: IAutoMovieMotionHumanBearing.ICoupleGrip | undefined =
      key.holds[index]?.grips;
    if (grip === undefined || grip.type === "borne") return null;
    if (grip.at !== undefined) return beneath(grip.at);
    if (grip.type === "own") {
      // The own region where it lies with the bearer in its stance.
      const bones: IAutoMovieResolvedBones =
        humanCarriedCouplingPoseStood(body, stance);
      const surface: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
        body.surfaces.regions[grip.region];
      const place: IAutoMovieMotionHumanCarriedCouplingPose.IHold =
        AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
          surface,
          bones[AutoMovieEngineBoneIndex[surface.bone]]!,
        );
      const anchored: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[coupled.anchor]]!;
      const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        anchored.worldRotation,
      );
      return {
        point: AutoMovieEngineQuaternion.rotateVector(
          unturn,
          AutoMovieEngineVector3.subtract(place.point, anchored.worldPosition),
        ),
        normal: AutoMovieEngineQuaternion.rotateVector(unturn, place.normal),
      };
    }
    if (frame === undefined) return null;
    const other: IAutoMovieMotionHumanBody = bodyOf(grip.role);
    const bones: IAutoMovieResolvedBones =
      humanCarriedCouplingPoseStood(other, { incline: 0, depth: 0 });
    const anchored: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[grip.role === "bearer" ? coupling.anchor : frame.anchor]]!;
    const surface: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
      other.surfaces.regions[grip.region];
    const place: IAutoMovieMotionHumanCarriedCouplingPose.IHold =
      AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
        surface,
        bones[AutoMovieEngineBoneIndex[surface.bone]]!,
      );
    const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      anchored.worldRotation,
    );
    const point: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      unturn,
      AutoMovieEngineVector3.subtract(place.point, anchored.worldPosition),
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      unturn,
      place.normal,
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
  SIDES.forEach((side: AutoMovieHumanSide, index: number): void => {
    const hold: IAutoMovieMotionHumanCarried.IHold | null =
      own.holds[index] ?? null;
    const held: IAutoMovieMotionHumanCarriedCouplingPose.IGrip | null =
      coupled.places[index] ?? null;
    const clasped: IAutoMovieMotionHumanCarriedCouplingPose.IHold | null =
      held === null ? clasp(index) : null;
    const local: IAutoMovieMotionHumanCarriedCouplingPose.IHold | null =
      held ?? clasped;
    if (hold === null || local === null) return;
    const grip: IAutoMovieMotionHumanBearing.ICoupleGrip | undefined =
      key.holds[index]?.grips;
    const tangent: IAutoMovieVector3 | undefined =
      held === null
        ? undefined
        : humanCarriedGrip(
            body,
            gripStance,
            side,
            coupled.anchor,
            held,
            hold,
            coupled.places[1 - index] === null,
          );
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
        from: at.reach,
        to: at.back,
        rest: humanArmAnglesAngles(context.entry.pose, side),
        goal: (
          posture: IAutoMovieMotionHumanPosture,
          _seconds: number,
        ): IAutoMovieHumanLimbGoal => {
          // The palm, not the wrist, lies on the held region, facing it, in
          // the frame of the bone the borne body rides, so a layer that tips
          // the bearer after this part carries the hand with the body.
          const anchor: IAutoMovieResolvedBone = humanCarriedCouplingPoseBones(
            body,
            posture,
            coupled.anchor,
            anchorBones,
          )[AutoMovieEngineBoneIndex[coupled.anchor]]!;
          const inverse: IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.inverse(anchor.worldRotation);
          function toBone(point: IAutoMovieVector3): IAutoMovieVector3 { return AutoMovieEngineQuaternion.rotateVector(
              inverse,
              AutoMovieEngineVector3.subtract(point, anchor.worldPosition),
            ); }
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
                    inverse,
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
                part: side === "left" ? "leftHand" : "rightHand",
                kind: "grip",
                from: at.from / duration,
                to: at.to / duration,
                load: 0,
                support: {
                  kind: "person",
                  subject:
                    grip.type === "own"
                      ? context.subject
                      : props.partners[grip.role]!,
                  region: grip.region,
                },
              } satisfies IAutoMovieMotionHumanContactWindow,
            ]),
        ...coupling.contacts
          .filter(
            (contact: IAutoMovieMotionCoupling.IContact): boolean =>
              contact.kind === "bear" &&
              contact.on.role === props.role &&
              contact.on.region === PALMS[index],
          )
          .map(
            (
              contact: IAutoMovieMotionCoupling.IContact,
            ): IAutoMovieMotionHumanContactWindow => ({
              part: side === "left" ? "leftHand" : "rightHand",
              kind: "grip",
              from: at.from / duration,
              to: at.to / duration,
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
          from: at.reach,
          to: at.back,
          weight,
        }),
      );
  });
  const channels: readonly AutoMovieMotionHumanChannel[] = primitives.flatMap(
    (
      primitive: IAutoMovieMotionHumanPrimitive,
    ): readonly AutoMovieMotionHumanChannel[] => primitive.channels,
  );
  const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: {
      duration,
      events: [],
      contacts: [],
      posture: (seconds: number): IAutoMovieMotionHumanPosture =>
        readHumanStance(context, seconds),
    },
    clock: props.phases.clock,
    primitives,
  });
  composed.prepare?.();
  const plan: IHumanPlan = {
    duration,
    events: [],
    contacts: composed.contacts,
    posture: (seconds: number): IAutoMovieMotionHumanPosture =>
      composed.posture(seconds),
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
    humanCarriedCouplingLoadLean(body, coupling, props.role);
  function tipped(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture {
    return humanCarriedLeanTipped(
      (stance.incline === 0 && stance.depth === 0) ||
        posture.limbs.leftLeg === undefined ||
        posture.limbs.rightLeg === undefined
        ? posture
        : bendLowerLower(
            body,
            posture,
            "squat",
            stance.incline,
            stance.depth,
            0,
          ),
      tip.pitch,
      tip.roll,
    );
  }
  const merge: (
    base: IAutoMovieMotionHumanPosture,
    written: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture = prepareHumanChannelMerge(STANCE);
  return {
    channels: [...STANCE, ...channels],
    plan: {
      ...plan,
      posture: (seconds: number): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture = plan.posture(seconds);
        const share: number = AutoMovieEngineMotionStack.weight(
          {
            from: at.reach,
            to: at.back,
            rise: at.from - at.reach,
            fall: at.back - at.to,
            peak: 1,
          },
          seconds,
        );
        return share === 0
          ? posture
          : merge(posture, mixHumanPosture(posture, tipped(posture), share));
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
  cast: readonly CastRole[],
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
    roles: cast,
    contacts: {},
    timing: (): IAutoMovieMotionMeetingTiming => ({
      ready: 0,
      stroke: 0,
      relax: 0,
    }),
    couple: (roles: readonly IAutoMovieMotionMeetingRole[]) => {
      function of(name: CastRole): IAutoMovieMotionMeetingRole | undefined { return roles.find(
          (r: IAutoMovieMotionMeetingRole): boolean => r.name === name,
        ); }
      const second: IAutoMovieMotionMeetingRole | undefined = of("second");
      return humanCarriedCouplingCoupleCouple(
        ROLES,
        of("bearer")!.body,
        of("borne")!.body,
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
function ordered(at: Record<"reach" | "from" | "to" | "back", number>): void {
  for (const [axis, before, after] of [
    ["reach", "reach", "from"],
    ["to", "from", "to"],
    ["back", "to", "back"],
  ] as const)
    if (axis === "to" ? !(at[after] > at[before]) : !(at[after] >= at[before]))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis,
        value: at[axis],
        feasible: {
          kind: "range",
          minimum: axis === "reach" ? null : at[before],
          maximum: axis === "reach" ? at.from : null,
          unit: "s",
        },
        reason: `the ${after} instant at ${at[after]} s falls before the ${before} instant at ${at[before]} s`,
        fix: "name the window's instants in the order reach, from, to, back",
      });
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
type Posture = (seconds: number) => IAutoMovieMotionHumanPosture;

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
 * The casts of one bearer and of two helpers.
 */
const PAIR: readonly CastRole[] = ["bearer", "borne"];
const TRIO: readonly CastRole[] = ["bearer", "borne", "second"];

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
 * The hands, left then right, and their palms' regions.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const PALMS: readonly AutoMovieHumanoidRegion[] = ["palmLeft", "palmRight"];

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
  return key.holds.flatMap(
    (
      hold: IAutoMovieMotionHumanBearing.ICoupleHold | null,
      index: number,
    ): IHumanCarriedCouplingSeatSeat[] =>
      hold === null ||
      hold.grips.type === "borne" ||
      hold.grips.at === undefined
        ? []
        : [{ hand: SIDES[index]!, at: hold.grips.at }],
  );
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
