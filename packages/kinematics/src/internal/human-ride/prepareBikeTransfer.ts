import {
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { goalFrame } from "../human-goals/goalFrame";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { supportSocket } from "../human-support/supportSocket";
import { supportSwing } from "../human-support/supportSwing";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { rigSite } from "../performance/retainedRigs";
import { rideMeets } from "./rideMeets";
import type { RideRoot } from "./RideRoot";

const up = { x: 0, y: 1, z: 0 };
const yaw = Q.prepareAxisAngle(up);
const rest = Sampling.prepareMinimumJerk();

/** Bind the stopped saddle and pedals once, then transport each measured ankle. */
export function prepareBikeTransfer(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  row: Reader.IAction,
  owner: Reader.ISubject,
  part: Extract<IHumanAction.Part, { type: "ride" }>,
  contacts: Reader.IContact[],
  goals: IGoalTrack[],
): Result<RideRoot, Finding, null> {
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
  if (change === undefined || !(start < change && change < end && lift > 0 && Number.isFinite(lift)) ||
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
  const seat = rigSite(rig, bones, "seat");
  if (!seat) return fail("site", "The rider has no seat socket.");
  const ground: Frame = stance ? { position: { x: stance.x, y: 0, z: stance.z }, rotation: yaw(stance.heading) } : owner.root;
  const seated: Frame = mount ? { position: V.subtract(saddle.value.position,
    Q.rotateVector(ground.rotation, seat.position)), rotation: ground.rotation } : owner.root;
  if (!rideMeets(Rigid.prepareCompose(seated)(seat), saddle.value))
    return fail("site", "The seated pelvis must meet the stationary saddle.");
  const forward = Q.rotateVector(yaw(line.heading), { x: 0, y: 0, z: 1 });
  for (const side of ["left", "right"] as const) {
    const foot = side === "left" ? "leftFoot" : "rightFoot";
    const name = side === "left" ? "soleLeft" : "soleRight";
    const socket = supportSocket(rig, bones, foot, name);
    const local = rigSite(rig, bones, name);
    if (!local || !socket) return fail("feet", "A measured sole is absent.", name);
    const planted = Rigid.prepareCompose(ground)(local);
    const point = planted.position;
    if (!rideMeets(planted, { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() }, true))
      return fail("stance", "The sole is not grounded.", name);
    const along = (point.x - line.x) * forward.x + (point.z - line.z) * forward.z;
    if (!Number.isFinite(along) || !(mount ? along > 0 : along < 0))
      return fail("line", "The measured sole must be beyond the mount line or before the dismount line.", along);
    const pedal = goalFrame(context, feet[side], instant, owner);
    if (!pedal.success) return pedal;
    const plate = { position: pedal.value.position, rotation: Q.multiply(MathOps.rotationBetween(
      Q.rotateVector(planted.rotation, { x: 0, y: -1, z: 0 }), Q.rotateVector(pedal.value.rotation, up),
    ), planted.rotation) };
    const first = (side === pivot) !== mount;
    const leave = first ? start : change, land = first ? change : end;
    const swing = supportSwing(mount ? planted : plate, mount ? plate : planted, leave, land, lift, rest);
    if (!swing) return fail("lift", "The swing cannot clear both endpoints.", lift);
    const parent = Rigid.prepareParent(socket);
    const floor = side === pivot;
    contacts.push({ performer, action, start: first ? change : start, end: first ? end : change,
      kind: "plant", part: foot, counterpart: floor ? null : id, socket: { type: "point", point: socket.position },
      support: floor ? { kind: "ground", height: 0 } : { kind: "prop", subject: id, point: feet[side].site } });
    goals.push({ performer, action, start, end, limb: side === "left" ? "leftLeg" : "rightLeg",
      at({ filmSecond }, rider) {
        const ankle = parent(swing(filmSecond).frame);
        return { success: true, value: { point: ankle.position, rotation: ankle.rotation,
          bend: V.add(ankle.position, Q.rotateVector(rider.root.rotation, { x: 0, y: 0, z: 1 })),
          reach: "exact", contact: socket.position, planted: filmSecond <= leave || filmSecond >= land } };
      },
    });
  }
  const from = mount ? ground : seated, to = mount ? seated : ground;
  const delta = V.subtract(to.position, from.position);
  const turn = Q.prepareSlerp(from.rotation, to.rotation);
  return { success: true, value: ({ filmSecond }) => {
    const u = (filmSecond - start) / (end - start);
    const share = rest.share(u);
    return { success: true, value: {
      root: { position: V.addScaled(from.position, delta, share), rotation: turn(share) },
      velocity: V.scale(delta, rest.rate(u) / (end - start)), angularVelocity: null,
    } };
  } };
}
