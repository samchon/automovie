import {
  AutoMovieGeometryMath,
  AutoMovieGeometryHumanoidJointAxes as Axes,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsJointRotation as Joint,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import {
  AutoMovieHumanDefaultHumanoidRom as Range,
  AutoMovieHumanoidRestFrame as Rest,
} from "@automovie/human";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { goalFrame } from "../human-goals/goalFrame";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { rigSite, type IRig } from "../performance/retainedRigs";

const up: Vector = { x: 0, y: 1, z: 0 };

/** Validate offered limbs and prepare defensive forearm blocks against stopped strikes. */
export function prepareOfferBlocks(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
): IAutoMovieResult<prepareOfferBlocks.IPrepared, IAutoMovieCompilerFinding, null> {
  const arms: IGoalTrack[] = [];
  const blocks = new Map<IHumanAction.Part, prepareOfferBlocks.IStrikeBlock>();
  const consumed = new Set<IHumanAction.Part>();
  const humans = snapshot.timing.humans ?? [];

  for (const { row, parts } of humans) {
    if (!context.actors.has(row.performer)) continue;
    context.visit?.(row);
    const times = new Map(
      row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
    );
    for (const part of parts) {
      if (part.type !== "offerLimb") continue;
      const start = times.get(part.props.start);
      const end = times.get(part.props.end);
      if (start === undefined || end === undefined || start >= end)
        return motionFailure("motion.strike", "timing", part.props.end,
          "an offer window closing after it opens", "The offered limb has an invalid window.",
          [row.action, "offerLimb"]);
      consumed.add(part);
      const limb = part.props.limb;
      if (!limb.endsWith("Arm")) continue;
      const side: AutoMovieHumanSide = limb.startsWith("left")
        ? "left"
        : "right";
      // When the action already drives this arm, clampOfferedTracks stops it on contact.
      if (parts.some((other) => (other.type === "reachArm" && other.props.side === side) ||
          ((other.type === "strike" || other.type === "reachStrike") && other.props.limb === limb))) continue;
      // Find an opposing strike targeting this defender during the offer window.
      // Match either an explicitly stopped strike or a landed strike answered by
      // this defensive offer window (e.g. a cover answering a placed jab).
      let incoming: { row: Reader.IAction; part: Extract<IHumanAction.Part, { type: "strike" }>; contact: number } | undefined;
      for (const other of humans) {
        if (other.row.performer === row.performer) continue;
        const otherTimes = new Map(
          other.row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
        );
        for (const candidate of other.parts) {
          if (candidate.type !== "strike" ||
              (candidate.props.outcome.type !== "stop" &&
                candidate.props.outcome.type !== "land")) continue;
          if (targetOwner(candidate.props.target) !== row.performer) continue;
          const contact = otherTimes.get(candidate.props.time);
          if (contact !== undefined && start <= contact && contact <= end) {
            incoming = { row: other.row, part: candidate, contact };
            break;
          }
        }
        if (incoming) break;
      }
      if (!incoming) continue;
      const rig = context.rigs.get(row.performer);
      const actor = context.base(row.performer, {
        filmSecond: incoming.contact,
        side: "left",
      });
      if (!rig?.resolve || !rig.skeleton || !actor) continue;
      const target = goalFrame(
        context,
        incoming.part.props.target,
        { filmSecond: incoming.contact, side: "left" },
        actor,
      );
      if (!target.success) return target;
      const normal = Q.rotateVector(target.value.rotation, up);
      const attacker = context.base(incoming.row.performer, {
        filmSecond: incoming.contact,
        side: "left",
      });
      const attackerRig = context.rigs.get(incoming.row.performer);
      const strikeSide: AutoMovieHumanSide = incoming.part.props.limb?.startsWith(
        "left",
      )
        ? "left"
        : "right";
      const attackerShoulder = attacker?.bones?.[Index[`${strikeSide}UpperArm`]];
      const incomingOrigin = attacker && attackerShoulder
        ? Rigid.preparePoint(attacker.root)(attackerShoulder.worldPosition)
        : undefined;
      const incomingDir = incomingOrigin
        ? V.normalize(V.subtract(incomingOrigin, target.value.position))
        : normal;
      const forearmR = segmentRadius(rig, `${side}LowerArm`);
      const handR = segmentRadius(attackerRig, `${strikeSide}Hand`) ?? forearmR;
      const standoff = forearmR && handR ? 2 * forearmR + handR : undefined;
      if (!standoff) continue;
      const blockPos = V.addScaled(
        target.value.position,
        incomingDir,
        standoff,
      );
      const blockGoal: Frame = {
        position: blockPos,
        rotation: Rotation.aimPlane(
          up,
          { x: 0, y: 0, z: 1 },
          incomingDir,
          up,
          0,
        ),
      };
      const solved = solveForearmBlock(rig, side, actor, blockGoal);
      if (!solved) return motionFailure("motion.strike", "reach", limb, "a reachable defensive forearm guard",
        "The offered forearm cannot cover the incoming line within joint range.", [row.action, limb]);
      const contactFrame: Frame = solved.site;
      // ozz-animation 744eb9d src/animation/offline/raw_animation_utils.cc:96-110,
      // test/animation/offline/raw_animation_utils_tests.cc:95-122.
      // Use the key immediately preceding the open interval.
      let raiseStart = row.entry;
      for (const { filmSecond } of row.instants)
        if (filmSecond < start && filmSecond > raiseStart)
          raiseStart = filmSecond;
      const returnEnd = row.interval.end;
      const collar = `${side}Shoulder` as const;
      const upper = `${side}UpperArm` as const;
      const lower = `${side}LowerArm` as const;
      const hand = `${side}Hand` as const;
      const resolve = rig.resolve;
      const skeleton = rig.skeleton.id;
      const holdJoints = solved.joints;
      arms.push({
        performer: row.performer, action: row.action, limb, start: raiseStart, end: returnEnd,
        bearing: true,
        at(instant, owner) {
          const t = instant.filmSecond;
          if (t < raiseStart || t > returnEnd)
            return { success: true, value: null };
          const u = t < start
            ? (start > raiseStart ? smooth((t - raiseStart) / (start - raiseStart)) : 1)
            : t > end
              ? (returnEnd > end ? smooth((returnEnd - t) / (returnEnd - end)) : 0)
              : 1;
          const pose = owner.motion?.pose ?? { skeleton, root: null, joints: [] };
          const joints = pose.joints.filter(({ bone }) => bone !== collar && bone !== upper && bone !== lower);
          for (const joint of holdJoints) {
            if (u === 1) joints.push(joint);
            else {
              // Tuck the elbow ahead of raising the upper arm, and drop the
              // upper arm ahead of extending the elbow on return so the arm
              // stays close to the torso and clear of the partner.
              const blend = joint.bone === lower ? 1 - (1 - u) * (1 - u) : u * u;
              const src = pose.joints.find((value) => value.bone === joint.bone);
              const axis = (key: "flexion" | "abduction" | "twist") => {
                const value = src?.[key] ?? Rest[joint.bone]?.[key]?.neutral ?? 0;
                return value + ((joint[key] ?? Rest[joint.bone]?.[key]?.neutral ?? 0) - value) * blend;
              };
              joints.push({ bone: joint.bone, flexion: axis("flexion"), abduction: axis("abduction"), twist: axis("twist") });
            }
          }
          const placed = { ...pose, joints };
          const bones = resolve(placed);
          const tip = bones[Index[hand]]!;
          const world = Rigid.preparePoint(owner.root);
          return { success: true, value: {
            point: world(tip.worldPosition), rotation: Q.multiply(owner.root.rotation, tip.worldRotation),
            bend: world(bones[Index[lower]]!.worldPosition), reach: "exact", fitted: { pose: placed, bones },
          } };
        },
      });
      blocks.set(incoming.part, {
        defender: row.performer,
        striker: incoming.row.performer,
        action: incoming.row.action,
        frame: contactFrame,
        release: end,
      });
    }
  }
  return { success: true, value: { arms, blocks, consumed } };
}

export namespace prepareOfferBlocks {
  export interface IStrikeBlock {
    readonly defender: string;
    readonly striker: string;
    readonly action: string;
    readonly frame: Frame;
    readonly release: number;
  }

  export interface IPrepared {
    readonly arms: readonly IGoalTrack[];
    readonly blocks: ReadonlyMap<IHumanAction.Part, IStrikeBlock>;
    readonly consumed: ReadonlySet<IHumanAction.Part>;
  }
}

function smooth(t: number): number {
  return Unit.smoothstep(Math.min(1, Math.max(0, t)));
}

function targetOwner(target: Target): string | undefined {
  if (target.type === "surfacePatch") {
    if ("kind" in target.of && target.of.kind === "person")
      return target.of.subject;
    if ("type" in target.of) return targetOwner(target.of);
    return undefined;
  }
  if (
    target.type === "site" ||
    target.type === "root" ||
    target.type === "link"
  )
    return target.entity;
  if (
    target.type === "offset" ||
    target.type === "proportional" ||
    target.type === "extended"
  )
    return targetOwner(target.of);
  return undefined;
}

function segmentRadius(
  rig: IRig | undefined,
  bone: AutoMovieHumanoidBone,
): number | undefined {
  const seg = (rig?.geometry ?? rig?.segments ?? rig?.profile)?.segments.find(
    (s) => s.bone === bone,
  );
  if (!seg?.shapes.length) return undefined;
  const child = rig?.skeleton?.bones.find((b) => b.parent === bone);
  const axis = child && V.length(child.rest.translation) > 1e-6
    ? V.normalize(child.rest.translation)
    : { x: 1, y: 0, z: 0 };
  let radius = 0;
  for (const shape of seg.shapes) {
    if (shape.kind === "capsule" || shape.kind === "sphere") {
      if (shape.radius > radius) radius = shape.radius;
    } else if (shape.kind === "hull") {
      const map = Rigid.preparePoint(shape.transform);
      let r = 0;
      for (const raw of shape.points) {
        const pt = map(raw);
        const along = V.dot(pt, axis);
        const d = V.length(V.subtract(pt, V.scale(axis, along)));
        if (d > r) r = d;
      }
      if (r > radius) radius = r;
    }
  }
  return radius > 0 && !AutoMovieGeometryMath.overflowsBinary64(radius)
    ? radius
    : undefined;
}

function solveForearmBlock(
  rig: IRig,
  side: AutoMovieHumanSide,
  actor: Reader.ISubject,
  targetWorld: Frame,
): { readonly joints: readonly IAutoMovieJointPose[]; readonly site: Frame } | undefined {
  const collar = `${side}Shoulder` as const;
  const upper = `${side}UpperArm` as const;
  const lower = `${side}LowerArm` as const;
  const arm = rig.skeleton?.bones.find((item) => item.bone === upper);
  const elbow = rig.skeleton?.bones.find((item) => item.bone === lower);
  const girdle = rig.skeleton?.bones.find((item) => item.bone === collar);
  const joint = actor.bones?.[Index[collar]];
  const region = side === "left" ? "forearmLeft" : "forearmRight";
  const pad = rig.sites.get(region);
  const wrist = rig.sites.get(side === "left" ? "wristLeft" : "wristRight");
  if (!joint || !girdle || !arm || !elbow || !rig.resolve || !rig.skeleton ||
      arm.parent !== collar || elbow.parent !== upper ||
      pad?.bone !== lower || wrist?.bone !== lower || !rig.human) return;
  const a = arm.constraint ?? Range[upper];
  const b = elbow.constraint ?? Range[lower];
  const c = girdle.constraint ?? Range[collar];
  if (!a || !b?.flexion || !b.twist || !c?.flexion || !c.abduction) return;
  const collarAxes = girdle.axes ?? Axes[collar];
  const lowerAxes = elbow.axes ?? Axes[lower];
  const upperAxes = arm.axes ?? Axes[upper];
  if (!collarAxes || !lowerAxes || !upperAxes) return;
  const lift = Joint.prepareJointToQuaternionOnBasis(collarAxes, Rest[collar]);
  const curl = Joint.prepareJointToQuaternionOnBasis(lowerAxes, Rest[lower]);
  const decode = Joint.prepareDecomposeJointRotation(upperAxes, Rest[upper], {
    bone: upper,
    constraint: a,
  });
  const scan = Rom.prepareScanJointRom(upper, a);
  const contact = pad.frame.position;
  const normal = Q.rotateVector(pad.frame.rotation, up);
  const length2 = V.dot(elbow.rest.translation, elbow.rest.translation) +
    V.dot(contact, contact);
  const parent = Rigid.bone(joint);
  const tangent = V.normalize(V.subtract(wrist.frame.position, contact));
  const flex = b.flexion;
  const local = Rigid.prepareRelative(actor.root)(targetWorld);
  const wantNormal = Q.rotateVector(local.rotation, up);
  const wantTangent = V.normalize({ x: side === "left" ? -1 : 1, y: 1, z: 0 });

  function elbowPlane(twist: number) {
    const turn = (flexion: number) => Q.multiply(
      elbow!.rest.rotation,
      curl({ flexion, abduction: 0, twist }),
    );
    const dot = (angle: number) => V.dot(
      elbow!.rest.translation,
      Q.rotateVector(turn(angle), contact),
    );
    const x = dot(0), opposite = dot(180);
    const bias = (x + opposite) / 2;
    const cosine = (x - opposite) / 2;
    const sine = dot(90) - bias;
    const scale = Math.hypot(cosine, sine);
    const phase = Math.atan2(sine, cosine);
    return { turn, twist, phase, scale, bias };
  }
  function support(flexion: number, abduction: number) {
    const pose = { bone: collar, flexion, abduction, twist: 0 };
    const rotation = Q.multiply(parent.rotation, lift(pose));
    const shoulder = V.add(
      parent.position,
      Q.rotateVector(rotation, arm!.rest.translation),
    );
    return {
      pose,
      shoulder,
      inverse: Q.inverse(Q.multiply(rotation, arm!.rest.rotation)),
    };
  }
  function solve(
    base: ReturnType<typeof support>,
    bend: ReturnType<typeof elbowPlane>,
  ) {
    const direction = V.subtract(local.position, base.shoulder);
    const projection = (V.dot(direction, direction) - length2) / 2;
    if (bend.scale <= 0 || Math.abs(projection - bend.bias) > bend.scale)
      return;
    const angle = Math.acos((projection - bend.bias) / bend.scale);
    const flexion = (angle + bend.phase) / Q.DEG2RAD;
    if (flexion < flex.min || flexion > flex.max) return;
    const forearm = bend.turn(flexion);
    const vector = V.add(
      elbow!.rest.translation,
      Q.rotateVector(forearm, contact),
    );
    const outward = Q.rotateVector(forearm, normal);
    if (
      !V.length(V.cross(direction, wantNormal)) ||
      !V.length(V.cross(vector, outward))
    )
      return;
    const axis = V.normalize(direction);
    const aim = Rotation.aimPlane(
      V.normalize(vector),
      outward,
      axis,
      wantNormal,
      0,
    );
    const first = Q.rotateVector(aim, outward);
    const second = Q.rotateVector(Q.multiply(aim, forearm), tangent);
    const cosine = V.dot(first, wantNormal) - V.dot(first, axis) * V.dot(axis, wantNormal)
      + (V.dot(second, wantTangent) -
        V.dot(second, axis) * V.dot(axis, wantTangent));
    const sine = V.dot(
      axis,
      V.add(V.cross(first, wantNormal), V.cross(second, wantTangent)),
    );
    const swivel = Q.prepareAxisAngle(axis)(
      Math.atan2(sine, cosine) / Q.DEG2RAD,
    );
    const rotation = Q.multiply(swivel, aim);
    const relative = Q.multiply(base.inverse, rotation);
    const angles = decode(relative);
    let failed = false;
    scan(
      { bone: upper, ...angles },
      (_axis, _value, excess) => {
        if (excess > Rom.ROM_TOLERANCE) failed = true;
      },
      relative,
    );
    if (failed) return;
    const lowerRotation = Q.multiply(rotation, forearm);
    const align = V.dot(Q.rotateVector(lowerRotation, normal), wantNormal);
    const across = V.dot(Q.rotateVector(lowerRotation, tangent), wantTangent);
    if (align <= 0) return;
    const joints: IAutoMovieJointPose[] = [
      base.pose,
      { bone: upper, ...angles },
      { bone: lower, flexion, abduction: 0, twist: bend.twist },
    ];
    return { score: align + across, joints };
  }

  const bends = [b.twist.min, b.twist.min / 2, 0, b.twist.max / 2, b.twist.max].map(
    elbowPlane,
  );
  let best: { score: number; joints: readonly IAutoMovieJointPose[] } | undefined;
  for (const f of [0, c.flexion.max / 2, c.flexion.max])
    for (const h of [0, c.abduction.min / 2, c.abduction.max / 2]) {
      const base = support(f, h);
      for (const bend of bends) {
        const solved = solve(base, bend);
        if (solved && (!best || solved.score > best.score)) best = solved;
      }
    }
  if (!best) return;
  const basePose = actor.motion?.pose ??
    { skeleton: rig.skeleton.id, root: null, joints: [] };
  const replaced = new Set<AutoMovieHumanoidBone>([collar, upper, lower]);
  const pose = {
    ...basePose,
    joints: [
      ...basePose.joints.filter((j) => !replaced.has(j.bone)),
      ...best.joints,
    ],
  };
  const bones = rig.resolve(pose);
  const resolved = rigSite(rig, bones, region);
  if (!resolved) return;
  return {
    joints: best.joints,
    site: Rigid.prepareCompose(actor.root)(resolved),
  };
}
