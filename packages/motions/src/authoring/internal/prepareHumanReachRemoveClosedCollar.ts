import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTimingSeconds } from "../../compose/internal/humanTimingSeconds";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { prepareFitHumanLimbKey } from "../../compose/prepared/prepareFitHumanLimbKey";
import { placeHumanKeys } from "../../compose/prepared/placeHumanKeys";
import { prepareHumanCurve } from "../../compose/prepared/prepareHumanCurve";
import { radiansHumanCurve } from "../../compose/prepared/radiansHumanCurve";
import { wardrobeHands } from "../../dressing/internal/wardrobeHands";
import { prepareLayPreparedLimb } from "../../perform/internal/prepareLayPreparedLimb";
import { prepareReadPreparedScalar } from "../../perform/internal/prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "../../perform/internal/prepareReadPreparedVector";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { AutoMovieMotionHumanGrip } from "../AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHandFrame } from "../AutoMovieMotionHumanHandFrame";
import { humanFrameScope } from "./humanFrameScope";
import { prepareHumanBeneath } from "./prepareHumanBeneath";
import type { HumanThreadInput, IHumanThreadMeasure } from "./prepareHumanReachThread";

/** Time the approach and axial lift of the collar from its displayed seat. */
export function measureHumanReachRemoveClosedCollar(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
): IHumanThreadMeasure {
  const route: IRemovalCourse = course(context, props);
  const entered: IAutoMovieVector3 = AutoMovieMotionHumanHandFrame.prepareOfPose(
    context.body, props.held!.hand, "grip",
  )(context.entry.pose).point;
  const opening: number = humanTimingTransport(AutoMovieEngineVector3.distance(entered, route.handle));
  const clear: number = opening + humanTimingTransport(
    AutoMovieEngineVector3.distance(route.seated.position, route.raised.position),
  );
  return { opening, clear, end: clear + humanTimingSeconds("brief") };
}

/** Take custody at the neck and lift the collar without changing its attitude. */
export function prepareHumanReachRemoveClosedCollar<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IThread<Instant>,
  times: IHumanThreadMeasure,
): IAutoMovieMotionHumanPreparedPart {
  const { garment, phases, held }: typeof props = props;
  const route: IRemovalCourse = course(context, props, times.opening);
  const radius: number = certifyLift(garment, route);
  const grip: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanGrip.on(context, {
    phases,
    side: held!.hand,
    target: route.target,
    time: props.times.opening,
    take: true,
    recourse: [],
    stages: [{
      type: "goal",
      start: props.times.clear,
      ...(times.clear === times.end ? {} : { end: "end" as Instant }),
      goal: {
        effector: { type: "held", prop: garment },
        target: { type: "world", transform: route.raised },
        track: "frozen",
        align: "frame",
        freedom: { type: "fixed" },
      },
    }],
  });
  // The retained hold owns custody from closure. Keep the contact for film
  // checks without publishing a second carrying span for the same hand.
  return {
    ...grip,
    tracks: grip.tracks.flatMap((track): IAutoMovieMotionHumanPreparedTrack[] =>
      track.type === "limb" && track.limb === `${held!.hand}Arm`
        ? [{ ...track, end: times.opening }, prepareLiftWrist(context, track, route, times, radius)]
        : [track],
    ),
    contacts: grip.contacts.map((contact: IAutoMovieMotionHumanPreparedContact): IAutoMovieMotionHumanPreparedContact =>
      contact.kind === "grip" && contact.support.kind === "prop" && contact.support.subject === garment
        ? { ...contact, support: { ...contact.support, point: held!.site, carries: false } }
        : contact,
    ),
    events: [...grip.events, { name: "collarClear", time: times.clear }],
  };
}

/** Keep the displayed wrist on the cast's fixed-attitude path. */
function prepareLiftWrist(
  context: IAutoMovieMotionHumanActionContext,
  track: IAutoMovieMotionHumanPreparedLimb,
  route: IRemovalCourse,
  times: IHumanThreadMeasure,
  radius: number,
): IAutoMovieMotionHumanPreparedLimb {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const { opening, clear }: IHumanThreadMeasure = times;
  const side = track.limb === "rightArm" ? "right" : "left";
  const hand = humanFrameScope.prepareLink(body, `${side}Hand`);
  const elbow = humanFrameScope.prepareLink(body, `${side}LowerArm`);
  const posture = prepareHumanBeneath(context)(opening);
  const prior = prepareLayPreparedLimb(body, track);
  const captured: IAutoMovieRigidTransform = hand(prior(opening, [], posture));
  const offset: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(captured)(route.seated);
  const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    route.raised.position, route.seated.position,
  );
  const path = prepareHumanCurve({
    type: "vector",
    keys: [
      { type: "stop", time: opening, value: captured.position },
      { type: "stop", time: clear, value: AutoMovieEngineVector3.add(captured.position, shift) },
    ],
  });
  const turn = prepareHumanCurve({
    type: "rotation",
    keys: [{ type: "stop", time: opening, value: captured.rotation }],
  });
  const position = prepareReadPreparedVector(path);
  const fit = prepareFitHumanLimbKey({
    body,
    limb: track.limb,
    command: "AutoMovieMotionHumanReach.thread",
    ...(context.work === undefined ? {} : { work: context.work }),
  });
  const swivel = prepareReadPreparedScalar(track.swivel);
  const twist = prepareReadPreparedScalar(track.twist);
  const prepared: Map<number, ILiftKey> = new Map([opening, clear].map(
    (time: number): [number, ILiftKey] => [time, {
      swivel: swivel(time) * 180 / Math.PI,
      twist: twist(time) * 180 / Math.PI,
    }],
  ));
  function key(time: number, index: number): ILiftKey {
    const known: ILiftKey | undefined = prepared.get(time);
    if (known !== undefined) return known;
    const seed = fit({
      type: "pass",
      time,
      pose: context.entry.pose,
      goal: {
        point: position(time),
        rotation: captured.rotation,
        bend: elbow(prior(time, [], posture)).position,
        elbow: "placed",
        freedom: { type: "fixed" },
        reach: "exact",
      },
    }, index);
    const made: ILiftKey = { swivel: seed.swivel, twist: seed.twist ?? 0 };
    prepared.set(time, made);
    return made;
  }
  function curve(keys: readonly number[], name: keyof ILiftKey): IAutoMovieMotionHumanPreparedLimb["swivel"] {
    return radiansHumanCurve(prepareHumanCurve({
      type: "scalar",
      angle: true,
      keys: keys.map((time, index) => ({
        type: time === opening || time === clear ? "stop" : "pass",
        time,
        value: key(time, index)[name],
      })),
    }));
  }
  function lift(keys: readonly number[]): IAutoMovieMotionHumanPreparedLimb {
    return {
      ...track,
      start: opening,
      position: path,
      rotation: turn,
      swivel: curve(keys, "swivel"),
      twist: curve(keys, "twist"),
    };
  }
  // The original stop keys fix the wrist's position. Refine its elbow and
  // forearm curves where the displayed wrist hits a ROM limit between them.
  function error(candidate: IAutoMovieMotionHumanPreparedLimb): (time: number) => number {
    const lay = prepareLayPreparedLimb(body, candidate);
    return (time: number): number => {
      const shown: IAutoMovieRigidTransform = hand(lay(time, [], posture));
      const prop: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(shown)(offset);
      const expected: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        route.seated.position,
        AutoMovieEngineVector3.subtract(position(time), captured.position),
      );
      const angle: number = AutoMovieEngineQuaternion.angle(prop.rotation, route.seated.rotation);
      return (AutoMovieEngineVector3.distance(prop.position, expected) +
        2 * radius * Math.sin(angle / 2)) / AutoMovieEngineFilmTolerance.REFINEMENT;
    };
  }
  const keys: readonly number[] = placeHumanKeys({
    times: [opening, clear],
    error: (seconds) => error(lift(seconds)),
  });
  const fitted: IAutoMovieMotionHumanPreparedLimb = lift(keys);
  const measured: (time: number) => number = error(fitted);
  const missed: number | undefined = keys.find((time) => measured(time) > 1);
  if (missed !== undefined)
    throw wardrobeHands.refusal("reach", { second: missed, limb: track.limb },
      "the wrist cannot retain the collar's fixed attitude on its lift");
  return fitted;
}

interface ILiftKey {
  swivel: number;
  twist: number;
}

interface IRemovalCourse {
  target: IAutoMovieMotionFrameTargetSite;
  handle: IAutoMovieVector3;
  seated: IAutoMovieRigidTransform;
  raised: IAutoMovieRigidTransform;
  shapes: readonly IAutoMoviePhysicalShape[];
  colliders: readonly IAutoMovieMotionHumanColliders.IPlaced[];
}

/**
 * Reverse the rigid axial passage of `prepareHumanReachClosedCollar` about
 * the displayed wear pose. The projected head footprint stays fixed as the
 * collar translates along the opening's normal.
 */
function course(
  context: IAutoMovieMotionHumanActionContext,
  { held, garment, opening }: HumanThreadInput,
  closure?: number,
): IRemovalCourse {
  if (held === undefined || context.entry.holds[held.hand] !== undefined)
    throw wardrobeHands.refusal("opening", opening, "a free hand must take the collar at its declared handle");
  if (context.carrier !== undefined || context.beneath?.length)
    throw wardrobeHands.refusal("base", context.subject, "a rigid collar removal needs a stationary head and neck");
  const reader: IAutoMovieMotionHumanPropReader = context.prop(garment);
  const { prop }: IAutoMovieMotionHumanPropReader = reader;
  const shapes: readonly IAutoMoviePhysicalShape[] = prop.shapes ?? [];
  if (prop.fixed || prop.soft !== undefined || prop.hasArticulations ||
      (prop.articulate !== undefined && prop.hasArticulations !== false) || prop.poseAt !== undefined || prop.point !== undefined ||
      prop.motion !== undefined || prop.tracks?.length || prop.tethers?.length || shapes.length === 0)
    throw wardrobeHands.refusal("opening", opening, "the collar needs a rigid rim and a fixed local aperture");
  const wornAt: number = closure === undefined ? context.entry.time : context.offset + closure;
  const wearer: ReturnType<NonNullable<IAutoMovieMotionHumanPropReader["wearerAt"]>> = reader.wearerAt?.(wornAt);
  if (wearer?.subject !== context.subject || wearer.bone !== "neck")
    throw wardrobeHands.refusal("opening", opening, "the displayed collar must be worn on this performer's neck at capture");
  const aperture: IAutoMovieAffordance = wardrobeHands.site(prop, opening, "aperture");
  const handle: IAutoMovieAffordance = wardrobeHands.site(prop, held.site, "handle");
  const local: IAutoMovieRigidTransform = wardrobeHands.middle(aperture);
  const seated: IAutoMovieRigidTransform = reader.frame(wornAt);
  const socket: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(seated)(local);
  const axis: IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareDirection(socket)({ x: 0, y: 0, z: 1 });
  const requested: readonly AutoMovieHumanoidBone[] = closure === undefined ? HEAD : UPPER;
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body, requested)(context.entry.pose);
  const crown: IAutoMovieVector3 = StrikingBody.prepareRegion(context.body, "crown")(bones).point;
  const neck: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    StrikingBody.prepareRegion(context.body, "nape")(bones).point,
    StrikingBody.prepareRegion(context.body, "throat")(bones).point,
  )(0.5);
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(AutoMovieEngineVector3.subtract(crown, neck));
  const film: number = AutoMovieEngineFilmTolerance.RIGID;
  if (AutoMovieEngineVector3.dot(axis, up) < Math.cos(AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI / 180))
    throw wardrobeHands.refusal("opening", opening, "the worn aperture must face up the displayed neck axis");
  const colliders: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    prepareHumanCollidersPlaced(context.body, requested)(bones);
  const project: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
    AutoMovieEngineRigidTransform.prepareRelative(socket);
  let high: number = -Infinity;
  for (const { bone, pose, shapes: parts } of colliders) {
    if (bone !== "head") continue;
    const at: IAutoMovieRigidTransform = project(pose);
    for (const shape of parts) {
      const { min, max }: IAutoMoviePhysicalShapeBounds.IResult = AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(at);
      if (Math.max(-min.x, max.x) > aperture.width! / 2 + film ||
          Math.max(-min.y, max.y) > aperture.height! / 2 + film)
        throw wardrobeHands.refusal("reach", opening, "the displayed head does not fit through the worn collar's aperture");
      high = Math.max(high, max.z);
    }
  }
  if (!(high > 0)) throw wardrobeHands.refusal("opening", opening, "the displayed collar must start below the crown");
  const inSocket: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.inverse(local);
  const low: number = Math.min(0, ...shapes.map((shape: IAutoMoviePhysicalShape): number =>
    AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(inSocket).min.z,
  ));
  return {
    target: { type: "site", entity: garment, site: held.site },
    handle: AutoMovieEngineRigidTransform.preparePoint(seated)(handle.frame.translation),
    seated,
    raised: {
      position: AutoMovieEngineVector3.addScaled(seated.position, axis, high - low + film),
      rotation: seated.rotation,
    },
    shapes, colliders,
  };
}

/** Bound the rigid sweep and its wrist fit's allowed positional drift. */
function certifyLift(garment: string, { shapes, colliders, seated, raised }: IRemovalCourse): number {
  const floor: number = -AutoMovieEngineFilmTolerance.RIGID;
  const gap: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk> =
    AutoMovieEnginePhysics.preparePhysicalShapeGjk(floor);
  const obstacles: readonly AutoMovieEnginePhysicsGjkTypes.ISolid[] = colliders.flatMap(({ pose, shapes }) =>
    shapes.map((shape: IAutoMoviePhysicalShape): AutoMovieEnginePhysicsGjkTypes.ISolid =>
      AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape)(pose),
    ),
  );
  let radius: number = 0;
  for (const shape of shapes) {
    const read: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid> =
      AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape);
    const swept: AutoMovieEnginePhysicsGjkTypes.ISolid = AutoMovieEnginePhysics.physicalShapeGjkCast(
      read(seated), read(raised), AutoMovieEngineFilmTolerance.REFINEMENT,
    );
    if (obstacles.some((other: AutoMovieEnginePhysicsGjkTypes.ISolid): boolean => gap(swept, other).lower < floor))
      throw wardrobeHands.refusal("reach", garment, "the collar rim cannot clear the displayed head or upper body during removal");
    const { min, max }: IAutoMoviePhysicalShapeBounds.IResult =
      AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(ORIGIN);
    radius = Math.max(radius, Math.hypot(
      Math.max(-min.x, max.x), Math.max(-min.y, max.y), Math.max(-min.z, max.z),
    ));
  }
  return radius;
}

const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const HEAD: readonly AutoMovieHumanoidBone[] = ["head", "neck"];
const UPPER: readonly AutoMovieHumanoidBone[] = [...HEAD, "chest", "upperChest", "leftShoulder", "rightShoulder"];
