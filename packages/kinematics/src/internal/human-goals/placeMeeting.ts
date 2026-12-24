import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Range } from "@automovie/human";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanTargetGrid,
  IAutoMovieMotionFrameTargetMeeting as Meeting,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IGoalContext } from "./IGoalContext";
import { handSite } from "./handSite";
import { meetingPalm } from "./meetingPalm";

const up: Vector = { x: 0, y: 1, z: 0 };
const forward: Vector = { x: 0, y: 0, z: 1 };

/** Place an unplaced two-hand meeting on the reach-proportional line between the
 * participants inside the exact intersection of both arms' measured reach bounds.
 */
export function placeMeeting(
  context: IGoalContext,
  start: number,
  placement: Pick<IAutoMovieMotionHumanMeeting.ISharePlacement, "roll"> & {
    readonly height: IAutoMovieMotionHumanTargetGrid.Height;
    readonly facing: IAutoMovieMotionHumanMeeting.KindFacing;
  },
  first: Meeting["meeting"]["roles"][number],
  second: Meeting["meeting"]["roles"][number],
  surface: IAutoMovieMotionHumanHand.Surface = "palm",
  clasp: boolean = false,
): readonly [shared: Frame, first: Frame["rotation"], second: Frame["rotation"]] | undefined {
  function measure({ subject, side }: typeof first) {
    if (typeof side !== "string") return;
    const actor = context.base(subject, { filmSecond: start });
    const rig = context.rigs.get(subject);
    const site = rig?.sites.get(handSite(side, surface));
    const shoulder = actor?.bones?.[Index[`${side}UpperArm`]];
    const elbow = actor?.bones?.[Index[`${side}LowerArm`]];
    const wrist = actor?.bones?.[Index[`${side}Hand`]];
    const hips = actor?.bones?.[Index.hips];
    if (!actor || !rig || !site || !shoulder || !elbow || !wrist || !hips)
      return;
    const world = Rigid.preparePoint(actor.root);
    const shoulderW = world(shoulder.worldPosition);
    const elbowW = world(elbow.worldPosition);
    const hipW = world(hips.worldPosition);
    const head = actor.bones?.[Index.head];
    const headW = head ? world(head.worldPosition) : undefined;
    const spine = actor.bones?.[Index.spine];
    const chest = actor.bones?.[Index.chest];
    const neck = actor.bones?.[Index.neck];
    const leftKnee = actor.bones?.[Index.leftLowerLeg];
    const rightKnee = actor.bones?.[Index.rightLowerLeg];
    const crown = rig.sites.get("crown");
    const upper = V.distance(shoulder.worldPosition, elbow.worldPosition);
    const lower = V.distance(elbow.worldPosition, wrist.worldPosition);
    const armSpan = upper + lower;
    const innerSpan = Math.abs(upper - lower);
    const handLen = V.length(site.frame.position);
    const totalSpan = armSpan + handLen;
    let band: number | undefined;
    switch (placement.height) {
      case "floor":
        band = actor.root.position.y;
        break;
      case "knee":
        band = leftKnee && rightKnee
          ? (world(leftKnee.worldPosition).y + world(rightKnee.worldPosition).y) / 2
          : (actor.root.position.y + hipW.y) / 2;
        break;
      case "hip":
        band = hipW.y;
        break;
      case "waist":
        band =
        spine ? world(spine.worldPosition).y : elbowW.y;
        break;
      case "chest":
        band =
        chest ? world(chest.worldPosition).y : (elbowW.y + shoulderW.y) / 2;
        break;
      case "shoulder":
        band = shoulderW.y;
        break;
      case "neck":
        band =
        neck ? world(neck.worldPosition).y : headW ? (shoulderW.y + headW.y) / 2 : undefined;
        break;
      case "eye":
        band = headW?.y;
        break;
      case "crown": {
        const crownBone = crown ? actor.bones?.[Index[crown.bone]] : undefined;
        band = crown && crownBone
          ? Rigid.prepareCompose(actor.root)(Rigid.prepareCompose(Rigid.bone(crownBone))(crown.frame)).position.y
          : headW?.y;
        break;
      }
      case "overhead":
        band = headW ? headW.y + upper : undefined;
        break;
    }
    if (band === undefined) return;
    const collarBone = `${side}Shoulder` as const;
    const collar = actor.bones?.[Index[collarBone]];
    const collarJoint = rig.skeleton?.bones.find(
      (item) => item.bone === collarBone,
    );
    const collarRange = collarJoint?.constraint ??
      (rig.human ? Range[collarBone] : undefined);
    return {
      side,
      actor,
      rig,
      site,
      armSpan,
      innerSpan,
      totalSpan,
      shoulder: shoulderW,
      band,
      pivot: rig.resolve && collar ? world(collar.worldPosition) : undefined,
      collarBone,
      collarFlex: collarRange?.flexion,
      collarAbd: collarRange?.abduction,
    };
  }
  const a = measure(first);
  const b = measure(second);
  if (
    !a ||
    !b ||
    a.armSpan <= 0 ||
    b.armSpan <= 0 ||
    Math3.overflowsBinary64(a.totalSpan + b.totalSpan)
  )
    return;
  const line = V.subtract(b.shoulder, a.shoulder);
  const horizontal = { x: line.x, y: 0, z: line.z };
  const hLen = V.length(horizontal);
  if (hLen <= 0) return;
  const toward = V.scale(horizontal, 1 / hLen);
  const position = V.prepareLerp(a.shoulder, b.shoulder)(
    a.totalSpan / (a.totalSpan + b.totalSpan),
  );
  let rotation: Frame["rotation"];
  if (placement.facing === "up") {
    rotation = Q.prepareAxisAngle(up)(Math.atan2(line.x, line.z) / Q.DEG2RAD);
  } else if (placement.facing === "down") {
    rotation = Rotation.aimPlane(up, forward, V.scale(up, -1), toward, 0);
  } else if (placement.facing === "medial") {
    const inward = V.scale(V.cross(up, toward), a.side === "right" ? 1 : -1);
    rotation = Rotation.aimPlane(up, forward, inward, toward, 0);
  } else {
    rotation = Rotation.aimPlane(up, forward, toward, up, 0);
  }
  // Derive each role's actual contact rotation to compute exact wrist-to-shoulder reach bounds.
  let rotA = rotation;
  let rotB: Frame["rotation"];
  if (surface === "fist") {
    const downAxis = V.scale(up, -1);
    const palmA = placement.roll === "medial"
      ? V.scale(V.cross(up, toward), a.side === "right" ? 1 : -1)
      : downAxis;
    const rev = V.scale(toward, -1);
    const palmB = placement.roll === "medial"
      ? V.scale(V.cross(up, rev), b.side === "right" ? 1 : -1)
      : downAxis;
    rotA = Rotation.aimPlane(up, forward, toward, palmA, 0);
    rotB = Rotation.aimPlane(up, forward, rev, palmB, 0);
  } else {
    rotA =
      meetingPalm(rotation, false, a.side, clasp ? context.rigs.get(first.subject) : undefined);
    rotB =
      meetingPalm(rotation, true, b.side, clasp ? context.rigs.get(second.subject) : undefined);
  }
  const desiredY: number = (a.band + b.band) / 2;
  position.y = desiredY;
  // A wrist must lie in the spherical shell between folded and extended
  // reach. Translate both shells to contact coordinates before intersecting
  // them with a line through the preferred meeting point.
  const shells = ([[a, rotA], [b, rotB]] as const).map(([arm, turn]) => {
    const wrist = Rigid.prepareParent(arm.site.frame)({
      position,
      rotation: turn,
    });
    return { arm, offset: V.subtract(wrist.position, arm.shoulder) };
  });
  function nearest(
    axis: Vector,
    low: number,
    high: number,
  ): number | undefined {
    let valid: Interval[] = [[low, high]];
    for (const { arm, offset } of shells) {
      const center: number = -V.dot(axis, offset);
      const perpendicular: Vector = V.addScaled(offset, axis, center);
      const squared: number = V.dot(perpendicular, perpendicular);
      const disc: number = arm.armSpan ** 2 - squared;
      if (disc < 0) return;
      const outer: number = Math.sqrt(disc);
      valid = valid.map(([lo, hi]): Interval =>
        [Math.max(lo, center - outer), Math.min(hi, center + outer)])
        .filter(([lo, hi]) => lo <= hi);
      if (squared < arm.innerSpan ** 2) {
        const inner: number = Math.sqrt(arm.innerSpan ** 2 - squared);
        valid = excludeOpen(valid, center - inner, center + inner);
      }
    }
    let best: number | undefined;
    for (const [lo, hi] of valid) {
      const candidate: number = Math.max(lo, Math.min(hi, 0));
      if (best === undefined || Math.abs(candidate) < Math.abs(best))
        best = candidate;
    }
    return best;
  }
  // Preserve the authored height whenever both arms can meet along the
  // shoulder segment. Opposed upward and downward palms have unequal reach.
  const along: number = hLen * a.totalSpan / (a.totalSpan + b.totalSpan);
  const shift: number | undefined = nearest(toward, -along, hLen - along);
  if (shift !== undefined)
    return [{ position: V.addScaled(position, toward, shift), rotation }, rotA, rotB];
  // A movable clavicle adds a third link, bounded by its declared flexion and
  // abduction ROM. Preserve the preferred height only when both arms can reach
  // it within their actual clavicle range; otherwise lift/lower along world up.
  function reachesWithClavicle(
    arm: NonNullable<ReturnType<typeof measure>>,
    offset: Vector,
  ): boolean {
    const direct: number = V.length(offset);
    if (direct >= arm.innerSpan && direct <= arm.armSpan) return true;
    if (!arm.pivot) return false;
    const wristPos: Vector = V.add(arm.shoulder, offset);
    const resolve = arm.rig.resolve;
    const skeleton = arm.rig.skeleton;
    if (resolve && skeleton && arm.collarFlex && arm.collarAbd) {
      const basePose = arm.actor.motion?.pose ??
        { skeleton: skeleton.id, root: null, joints: [] };
      const otherJoints = basePose.joints.filter(
        (item) => item.bone !== arm.collarBone,
      );
      const toWorld = Rigid.preparePoint(arm.actor.root);
      const upperIdx = Index[`${arm.side}UpperArm`];
      const flexVals = [arm.collarFlex.min, 0, arm.collarFlex.max];
      const abdVals = [arm.collarAbd.min, 0, arm.collarAbd.max];
      for (const fl of flexVals) {
        for (const ab of abdVals) {
          if (fl === 0 && ab === 0) continue;
          const bones = resolve({
            ...basePose,
            joints: [
              ...otherJoints,
              { bone: arm.collarBone, flexion: fl, abduction: ab, twist: 0 },
            ],
          });
          const moved = bones[upperIdx];
          if (!moved) continue;
          const distance: number = V.distance(
            toWorld(moved.worldPosition),
            wristPos,
          );
          if (distance >= arm.innerSpan && distance <= arm.armSpan) return true;
        }
      }
      return false;
    }
    const clavicle: number = V.distance(arm.shoulder, arm.pivot);
    const distance: number = V.distance(wristPos, arm.pivot);
    return distance >= Math.max(arm.innerSpan - clavicle, clavicle - arm.armSpan) &&
      distance <= arm.armSpan + clavicle;
  }
  if (shells.some(({ arm }) => arm.pivot) &&
      shells.every(({ arm, offset }) => reachesWithClavicle(arm, offset)))
    return [{ position, rotation }, rotA, rotB];
  const rise: number | undefined = nearest(up, -Infinity, Infinity);
  if (rise === undefined) return;
  return [{ position: V.addScaled(position, up, rise), rotation }, rotA, rotB];
}

type Interval = readonly [low: number, high: number];

/** Subtract open dead-zone `(cutLow, cutHigh)` from closed vertical intervals. */
function excludeOpen(
  intervals: readonly Interval[],
  cutLow: number,
  cutHigh: number,
): Interval[] {
  if (cutHigh <= cutLow) return [...intervals];
  const out: Interval[] = [];
  for (const [lo, hi] of intervals) {
    if (cutHigh <= lo || cutLow >= hi) out.push([lo, hi]);
    else {
      if (lo <= cutLow) out.push([lo, cutLow]);
      if (cutHigh <= hi) out.push([cutHigh, hi]);
    }
  }
  return out;
}
