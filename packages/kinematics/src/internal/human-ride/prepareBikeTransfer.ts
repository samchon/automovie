import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryHumanoidRomOperations as Rom,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { goalFrame } from "../human-goals/goalFrame";
import { footBend } from "../human-support/footBend";
import { pitchFoot } from "../human-support/pitchFoot";
import { supportSocket } from "../human-support/supportSocket";
import { supportSwing } from "../human-support/supportSwing";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { rigSite } from "../performance/retainedRigs";
import type { RideRoot } from "./RideRoot";
import { rideMeets } from "./rideMeets";
import { saddleSocket } from "./saddleSocket";

const up = { x: 0, y: 1, z: 0 };
const yaw = Q.prepareAxisAngle(up);
const roll = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 });
const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const rest = Sampling.prepareMinimumJerk();
const flexion = Rom.ANKLE_DORSIFLEXION.unloaded * Q.DEG2RAD / 2;
const shinY = Math.cos(flexion), shinZ = Math.sin(flexion);

/** Bind the stopped saddle and pedals once, then transport each measured ankle. */
export function prepareBikeTransfer(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  row: Reader.IAction,
  owner: Reader.ISubject,
  part: Extract<IHumanAction.Part, { type: "ride" }>,
  contacts: Reader.IContact[],
  goals: IGoalTrack[],
  release?: Reader.ISubject,
): Result<RideRoot, Finding, null> {
  const { performer, action, interval: { start, end } } = row;
  const { site, feet, transfer } = part.props;
  const id = site.entity;
  const rig = context.rigs.get(performer);
  const bones = owner.bones;
  const fail = (
    field: string,
    reason: string,
    value: string | number = action,
  ) =>
    motionFailure(
      "motion.ride",
      "contact",
      value,
      "a grounded transfer on a stopped bicycle",
      reason,
      [performer, action, "transfer", field],
    );
  if (!id || !feet || !transfer || site.type !== "site" || feet.left.entity !== id ||
      feet.right.entity !== id || feet.left.site === feet.right.site || !rig || !bones)
    return fail("site", "The saddle and two distinct pedals must belong to the same carrier.");
  const { mode, pivot, line, stance, lift } = transfer;
  const mount = mode === "mount";
  const change = row.instants.find(
    (a) => a.name === transfer.switchAt,
  )?.filmSecond;
  if (change === undefined || !(start < change &&
    change < end &&
    lift > 0 &&
    Number.isFinite(lift)) ||
      (mount ? !!stance : !stance) || row.entryBase !== (mount ? "standing" : "seated"))
    return fail("switchAt", "The transfer needs an interior exchange, positive lift and the correct entry posture.");
  const { timing } = snapshot;
  if (timing.entities?.some((e) => e.performer === id && e.clock.start < end && e.stop > start) ||
      timing.tracks.some((e) => e.performer === id && e.start < end && e.stop > start) ||
      timing.humans?.some((e) => e.row.performer === id) ||
      (!context.actors.has(id) &&
        (!context.declarations.get(id)?.fixed ||
        context.props.drives?.has(id))))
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
  const seat = saddleSocket(
    rig,
    bones,
    context.rigs.get(id)?.saddleDepths?.get(site.site),
  );
  if (!seat) return fail("site", "The rider has no seat socket.");
  const ground: Frame = stance
    ? {
        position: { x: stance.x, y: 0, z: stance.z },
        rotation: yaw(stance.heading),
      }
    : owner.root;
  const seated: Frame = mount
    ? {
        position: V.subtract(
          saddle.value.position,
          Q.rotateVector(ground.rotation, seat.position),
        ),
        rotation: ground.rotation,
      }
    : owner.root;
  if (!rideMeets(Rigid.prepareCompose(seated)(seat), saddle.value))
    return fail("site", "The seated pelvis must meet the stationary saddle.");
  const forward = Q.rotateVector(yaw(line.heading), { x: 0, y: 0, z: 1 });
  const exchange = V.prepareLerp(ground.position, seated.position)(0.5);
  const facing = Q.prepareSlerp(ground.rotation, seated.rotation)(0.5);
  // Split the pedal-side half of the pivot swing between arrival of
  // the ball and settling the heel under load. Reverse on dismount.
  const settle = (mount ? end - change : change - start) / 4;
  for (const side of ["left", "right"] as const) {
    const foot = side === "left" ? "leftFoot" : "rightFoot";
    const name = rig.human
      ? side === "left"
        ? "ballLeft"
        : "ballRight"
      : side === "left"
        ? "soleLeft"
        : "soleRight";
    const socket = supportSocket(rig, bones, foot, name);
    const local = rigSite(rig, bones, name);
    if (!local || !socket)
      return fail("feet", "A measured sole is absent.", name);
    const planted = Rigid.prepareCompose(ground)(local);
    const sole = rig.human
      ? rigSite(rig, bones, side === "left" ? "soleLeft" : "soleRight")
      : local;
    if (!sole) return fail("feet", "A measured sole is absent.", name);
    const point = Rigid.preparePoint(ground)(sole.position);
    if (
      !rideMeets(planted, { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() }, true)
    )
      return fail("stance", "The sole is not grounded.", name);
    const along = (point.x -
      line.x) * forward.x +
      (point.z -
      line.z) * forward.z;
    if (!Number.isFinite(along) || !(mount ? along > 0 : along < 0))
      return fail("line", "The measured sole must be beyond the mount line or before the dismount line.", along);
    const pedal = goalFrame(context, feet[side], instant, owner);
    if (!pedal.success) return pedal;
    const plate = {
      position: pedal.value.position,
      rotation: Q.multiply(
        MathOps.rotationBetween(
          Q.rotateVector(planted.rotation, { x: 0, y: -1, z: 0 }),
          Q.rotateVector(pedal.value.rotation, up),
        ),
        planted.rotation,
      ),
    };
    const first = (side === pivot) !== mount;
    const floor = side === pivot;
    const lever = Math.abs(socket.position.z);
    const heel = rig.human && lever > 0
      ? Math.asin(Math.min(1, lift / lever)) / Q.DEG2RAD
      : 0;
    const load = floor && heel ? settle : 0;
    const leave = first ? start + load : change, land = first ? change : end - load;
    const swing = supportSwing(
      mount ? planted : plate,
      mount ? plate : planted,
      leave,
      land,
      lift,
      rest,
      undefined,
      true,
    );
    if (!swing)
      return fail("lift", "The swing cannot clear both endpoints.", lift);
    const parent = Rigid.prepareParent(socket);
    // At exchange both feet bear. Intersect their reach spheres with the
    // vertical through the mid-transfer pelvis, once, before any seeks.
    // The horizontal projection is unchanged by a turn about the up axis.
    const hip = bones[Index[side === "left"
      ? "leftUpperLeg"
      : "rightUpperLeg"]];
    const knee = bones[Index[side === "left"
      ? "leftLowerLeg"
      : "rightLowerLeg"]];
    const ankle = bones[Index[foot]];
    if (!hip || !knee || !ankle)
      return fail("feet", "The transfer needs both leg segments.", foot);
    const thigh = V.distance(hip.worldPosition, knee.worldPosition);
    const shin = V.distance(knee.worldPosition, ankle.worldPosition);
    const reach = thigh + shin;
    // Aim midway between neutral and the unloaded flexion limit. The
    // knee-to-ball vector is then fixed in the foot's sagittal plane.
    const y = shin * shinY -
      socket.position.y, z = shin * shinZ -
      socket.position.z;
    const span = Math.hypot(y, z), lag = Math.atan2(z, y);
    const difference = span * span - thigh * thigh;
    const offset = Q.rotateVector(facing, hip.worldPosition);
    const bound = parent(floor ? planted : plate).position;
    const dx = exchange.x + offset.x -
      bound.x, dz = exchange.z + offset.z -
      bound.z;
    const height = reach * reach - dx * dx - dz * dz;
    if (!(height >=
      0))
      return fail("feet", "The exchange exceeds horizontal leg reach.", foot);
    exchange.y = Math.min(exchange.y, bound.y + Math.sqrt(height) - offset.y);
    contacts.push({
      performer,
      action,
      start: first ? change : start,
      end: first ? end : change,
      kind: "plant",
      part: foot,
      counterpart: floor ? null : id,
      socket: { type: "point", point: socket.position },
      support: floor
        ? { kind: "ground", height: 0 }
        : { kind: "prop", subject: id, point: feet[side].site },
    });
    if (load) contacts.push({ performer, action, start: mount ? land : start, end: mount ? end : leave,
      kind: "plant", part: foot, counterpart: id, socket: { type: "point", point: socket.position },
      support: { kind: "prop", subject: id, point: feet[side].site } });
    goals.push({ performer, action, start, end, limb: side === "left" ? "leftLeg" : "rightLeg",
      at({ filmSecond }, rider) {
        const placement = swing(filmSecond).frame;
        const planted = filmSecond <= leave || filmSecond >= land;
        let goal = parent(placement);
        const elapsed = mount ? filmSecond - land : leave - filmSecond;
        if (heel && span && (!planted || (elapsed >= 0 && elapsed < settle))) {
          const share = planted ? 0 : rest.share(2 * Math.min(filmSecond - leave, land - filmSecond) / (land - leave));
          const offset = V.subtract(Rigid.preparePoint(Rigid.inverse(rider.root))(goal.position), hip.worldPosition);
          // Solve the hip-knee-ball triangle on the forward branch.
          // Limit retraction of the forefoot lever to clearance above
          // the floor. After contact, ease off around the fixed ball.
          const depth = Math.hypot(offset.x, offset.y) - socket.position.y;
          const ahead = offset.z + socket.position.z;
          const distance = Math.hypot(depth, ahead);
          const cosine = distance ? (distance * distance + difference) / (2 * distance * span) : 1;
          const angle = Math.acos(Math.max(-1, Math.min(1, cosine))) - Math.atan2(ahead, depth) - lag;
          const ceiling = Math.acos(1 - Math.min(1, Math.max(0, placement.position.y / lever)));
          const extra = Math.min(Math.max(0, angle), ceiling) / Q.DEG2RAD *
            (planted ? 1 - rest.share(elapsed / settle) : 1);
          const rise = Math.max(heel * share, extra);
          const bank = Math.atan2(offset.x, -offset.y) / Q.DEG2RAD * Math.min(1, rise / heel);
          const rotation = Q.multiply(goal.rotation, Q.multiply(roll(bank), pitch(rise)));
          goal = { rotation, position: V.subtract(placement.position, Q.rotateVector(rotation, socket.position)) };
        }
        const joint = Rigid.preparePoint(rider.root)(hip.worldPosition);
        // The mounted foot pitches under the same limit, so a transfer that
        // ends on the pedal meets the riding attitude.
        if (rig.human)
          goal = pitchFoot(joint, goal, thigh, shin, socket.position, Rom.ANKLE_DORSIFLEXION.unloaded);
        const pole = V.add(goal.position, Q.rotateVector(rider.root.rotation, { x: 0, y: 0, z: 1 }));
        return { success: true, value: { point: goal.position, rotation: goal.rotation,
          bend: rig.human ? footBend(joint, goal, thigh, shin, pole) : pole,
          reach: "exact", contact: socket.position, planted } };
      },
    });
  }
  const from = mount ? ground : seated, to = mount ? seated : ground;
  const incoming = V.subtract(exchange, from.position);
  const outgoing = V.subtract(to.position, exchange);
  const turn = Q.prepareSlerp(from.rotation, to.rotation);
  const withdrawal = release?.motion?.pose.joints.filter(({ bone }) =>
    /^(spine|neck|head|(left|right)(UpperArm|LowerArm|Hand))$/.test(bone)).map((
      joint,
    ) => {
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
  return {
    success: true,
    value: ({ filmSecond }) => {
      const first = filmSecond < change;
      const delta = first ? incoming : outgoing;
      const duration = first ? change - start : end - change;
      const u = (filmSecond - (first ? start : change)) / duration;
      const share = rest.share(u);
      return {
        success: true,
        value: {
          trunk: first ? withdrawal?.map((read) => read(share)) : undefined,
          root: {
            position: V.addScaled(
              first ? from.position : exchange,
              delta,
              share,
            ),
            rotation: turn((first ? share : 1 + share) / 2),
          },
          velocity: V.scale(delta, rest.rate(u) / duration),
          angularVelocity: null,
        },
      };
    },
  };
}
