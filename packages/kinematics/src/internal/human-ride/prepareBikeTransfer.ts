import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryHumanoidRomOperations as Rom,
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { goalFrame } from "../human-goals/goalFrame";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { footBend } from "../human-support/footBend";
import { pitchFoot } from "../human-support/pitchFoot";
import { supportSocket } from "../human-support/supportSocket";
import { supportSwing } from "../human-support/supportSwing";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { rigSite } from "../performance/retainedRigs";
import type { RideRoot } from "./RideRoot";
import { pedalTerms } from "./pedalTerms";
import { saddleSocket } from "./saddleSocket";

interface IProps {
  readonly snapshot: IPerformanceSnapshot;
  readonly context: IGoalContext;
  readonly row: Reader.IAction;
  readonly owner: Reader.ISubject;
  readonly part: Extract<IHumanAction.Part, { type: "ride" }>;
  /** World height of the ground that the feet leave or reach. */
  readonly floor: number;
  readonly contacts: Reader.IContact[];
  readonly goals: IGoalTrack[];
  /** The hands on the handlebars as a dismount begins. */
  readonly release?: Reader.ISubject;
}

const up: Vector = { x: 0, y: 1, z: 0 };
const yaw = Q.prepareAxisAngle(up);
const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const rest = Sampling.prepareMinimumJerk();

/**
 * Get on or off a stopped bicycle: one foot stays while the other crosses, and
 * the pelvis passes halfway between the ground stance and the saddle at the
 * exchange, no higher than both legs reach.
 */
export function prepareBikeTransfer(input: IProps): Result<RideRoot, Finding, null> {
  const { snapshot, context, row, owner, part, floor, contacts, goals, release } = input;
  const { performer, action, interval: { start, end } } = row;
  const { site, feet, transfer } = part.props;
  const id = site.entity;
  const rig = context.rigs.get(performer);
  const bones = owner.bones;
  const fail = (field: string, reason: string, value: string | number = action) =>
    motionFailure("motion.ride", "contact", value, "a grounded transfer on a stopped bicycle",
      reason, [performer, action, "transfer", field]);
  if (!id || !feet || !transfer || site.type !== "site" || feet.left.entity !== id ||
      feet.right.entity !== id || feet.left.site === feet.right.site || !rig || !bones)
    return fail("site", "The saddle and two distinct pedals must belong to the same carrier.");
  const { mode, pivot, line, stance, lift } = transfer;
  const mount = mode === "mount";
  const change = row.instants.find((a) => a.name === transfer.switchAt)?.filmSecond;
  if (change === undefined || !(start < change && change < end && lift > 0) ||
      (mount ? !!stance : !stance) || row.entryBase !== (mount ? "standing" : "seated"))
    return fail("switchAt", "The transfer needs an interior exchange, positive lift and the correct entry posture.");
  const { timing } = snapshot;
  if (timing.entities?.some((e) => e.performer === id && e.clock.start < end && e.stop > start) ||
      timing.tracks.some((e) => e.performer === id && e.start < end && e.stop > start) ||
      timing.humans?.some((e) => e.row.performer === id) ||
      (!context.actors.has(id) && (!context.declarations.get(id)?.fixed || context.props.drives?.has(id))))
    return fail("site", "A moving carrier cannot support the stopped transfer.", id);
  const instant = { filmSecond: start, side: "right" } as const;
  if (context.actors.has(id)) {
    const body = context.base(id, instant);
    if (!body || (body.velocity && V.length(body.velocity) !== 0) ||
        (body.angularVelocity && V.length(body.angularVelocity) !== 0))
      return fail("site", "The bicycle must be stopped at the transfer.", id);
  }
  const saddle = goalFrame(context, site, instant, owner);
  if (!saddle.success) return saddle;
  const seat = saddleSocket(rig, bones, context.rigs.get(id)?.saddleDepths?.get(site.site));
  if (!seat) return fail("site", "The rider has no seat socket.");
  const ground: Frame = stance ? { position: { x: stance.x, y: floor, z: stance.z }, rotation: yaw(stance.heading) } : owner.root;
  const facingSaddle = mount ? ground.rotation : owner.root.rotation;
  const seated: Frame = { rotation: facingSaddle,
    position: V.subtract(saddle.value.position, Q.rotateVector(facingSaddle, seat.position)) };
  const forward = Q.rotateVector(yaw(line.heading), { x: 0, y: 0, z: 1 });
  const exchange = V.prepareLerp(ground.position, seated.position)(0.5);
  const facing = Q.prepareSlerp(ground.rotation, seated.rotation)(0.5);
  // Split the pedal-side half of the pivot swing between the way of the ball
  // to the pedal and its settling under load. Reverse on dismount.
  const settle = (mount ? end - change : change - start) / 4;
  for (const side of ["left", "right"] as const) {
    const foot = `${side}Foot` as const;
    const name = rig.human ? (side === "left" ? "ballLeft" : "ballRight")
      : (side === "left" ? "soleLeft" : "soleRight");
    const socket = supportSocket(rig, bones, foot, name);
    const local = rigSite(rig, bones, name);
    const sole = rig.human ? rigSite(rig, bones, side === "left" ? "soleLeft" : "soleRight") : local;
    if (!local || !socket || !sole) return fail("feet", "A measured sole is absent.", name);
    /** Lay the sole on a surface with the heading that the stance gives it. */
    const stand: Frame = Rigid.prepareCompose(ground)(local);
    const laid = (position: Vector, normal: Vector): Frame => ({ position,
      rotation: Q.multiply(MathOps.rotationBetween(Q.rotateVector(stand.rotation, { x: 0, y: -1, z: 0 }), normal), stand.rotation) });
    const planted = laid({ ...stand.position, y: floor }, up);
    const point = Rigid.preparePoint(ground)(sole.position);
    const along = (point.x - line.x) * forward.x + (point.z - line.z) * forward.z;
    if (!(mount ? along > 0 : along < 0))
      return fail("line", "The measured sole must be beyond the mount line or before the dismount line.", along);
    const pedal = goalFrame(context, feet[side], instant, owner);
    if (!pedal.success) return pedal;
    const plate = laid(pedal.value.position, Q.rotateVector(pedal.value.rotation, up));
    const first = (side === pivot) !== mount;
    const standsOnGround = side === pivot;
    const lever = Math.abs(socket.position.z);
    const heel = rig.human && lever > 0 ? Math.asin(Math.min(1, lift / lever)) / Q.DEG2RAD : 0;
    const load = standsOnGround && rig.human ? settle : 0;
    const leave = first ? start + load : change, land = first ? change : end - load;
    const swing = supportSwing(mount ? planted : plate, mount ? plate : planted, leave, land, lift, rest, undefined, true);
    if (!swing) return fail("lift", "The swing cannot clear both endpoints.", lift);
    const parent = Rigid.prepareParent(socket);
    const hip = bones[Index[`${side}UpperLeg`]];
    const knee = bones[Index[`${side}LowerLeg`]];
    const ankle = bones[Index[foot]];
    if (!hip || !knee || !ankle) return fail("feet", "The transfer needs both leg segments.", foot);
    const thigh = V.distance(hip.worldPosition, knee.worldPosition);
    const shin = V.distance(knee.worldPosition, ankle.worldPosition);
    // At the exchange both feet bear. Lower the pelvis on its vertical to where
    // the reach spheres of both legs meet it, or to the ankle's own height.
    const offset = Q.rotateVector(facing, hip.worldPosition);
    const bound = parent(standsOnGround ? planted : plate).position;
    const reach = thigh + shin;
    const height = Math.max(0, reach * reach - (exchange.x + offset.x - bound.x) ** 2 - (exchange.z + offset.z - bound.z) ** 2);
    exchange.y = Math.min(exchange.y, bound.y + Math.sqrt(height) - offset.y);

    const bearing = { performer, action, kind: "plant" as const, part: foot, socket: { type: "point" as const, point: socket.position } };
    const onPedal = { counterpart: id, support: { kind: "prop" as const, subject: id, point: feet[side].site } };
    contacts.push({ ...bearing, start: first ? change : start, end: first ? end : change,
      ...(standsOnGround ? { counterpart: null, support: { kind: "ground" as const, height: floor } } : onPedal) });
    if (load) contacts.push({ ...bearing, ...onPedal, start: mount ? land : start, end: mount ? end : leave });
    const terms = pedalTerms(rig, performer, side, feet[side], socket.position);
    goals.push({ performer, action, start, end, limb: `${side}Leg`,
      terms({ filmSecond }) {
        const { phase } = swing(filmSecond);
        const share = mount ? phase : 1 - phase;
        return share > 0 ? terms(share) : null;
      },
      at({ filmSecond }, rider) {
        const { frame } = swing(filmSecond);
        const bears = filmSecond <= leave || filmSecond >= land;
        let goal = parent(frame);
        if (heel && !bears) {
          // The heel leads the forefoot out of its place and follows it down.
          const rise = heel * rest.share(2 * Math.min(filmSecond - leave, land - filmSecond) / (land - leave));
          const rotation = Q.multiply(goal.rotation, pitch(rise));
          goal = { rotation, position: V.subtract(frame.position, Q.rotateVector(rotation, socket.position)) };
        }
        const joint = Rigid.preparePoint(rider.root)(hip.worldPosition);
        // The mounted foot pitches under the riding law's limit, so a transfer
        // that ends on the pedal meets the riding attitude.
        if (rig.human) goal = pitchFoot(joint, goal, thigh, shin, socket.position, Rom.ANKLE_DORSIFLEXION.unloaded);
        const pole = V.add(goal.position, Q.rotateVector(rider.root.rotation, { x: 0, y: 0, z: 1 }));
        return { success: true, value: { point: goal.position, rotation: goal.rotation,
          bend: rig.human ? footBend(joint, goal, thigh, shin, pole) : pole,
          reach: bears ? "exact" : "along", contact: socket.position, planted: bears } };
      },
    });
  }
  const from = mount ? ground : seated, to = mount ? seated : ground;
  const incoming = V.subtract(exchange, from.position);
  const outgoing = V.subtract(to.position, exchange);
  const turn = Q.prepareSlerp(from.rotation, to.rotation);
  const withdrawal = release?.motion?.pose.joints.filter(({ bone }) =>
    /^(spine|neck|head|(left|right)(UpperArm|LowerArm|Hand))$/.test(bone)).map((joint) => {
    const { bone } = joint;
    const target = owner.motion?.pose.joints.find((item) => item.bone === bone);
    function axis(name: "flexion" | "abduction" | "twist") {
      const neutral = AutoMovieHumanoidRestFrame[bone]?.[name]?.neutral ?? 0;
      const from = joint[name] ?? neutral;
      const delta = (target?.[name] ?? neutral) - from;
      return (u: number) => from + u * delta;
    }
    const flexion = axis("flexion"), abduction = axis("abduction"), twist = axis("twist");
    return (u: number) => ({ bone, flexion: flexion(u), abduction: abduction(u), twist: twist(u) });
  });
  return { success: true, value: ({ filmSecond }) => {
    const first = filmSecond < change;
    const delta = first ? incoming : outgoing;
    const duration = first ? change - start : end - change;
    const u = (filmSecond - (first ? start : change)) / duration;
    const share = rest.share(u);
    return { success: true, value: {
      trunk: first ? withdrawal?.map((read) => read(share)) : undefined,
      root: { position: V.addScaled(first ? from.position : exchange, delta, share),
        rotation: turn((first ? share : 1 + share) / 2) },
      velocity: V.scale(delta, rest.rate(u) / duration), angularVelocity: null,
    } };
  } };
}
