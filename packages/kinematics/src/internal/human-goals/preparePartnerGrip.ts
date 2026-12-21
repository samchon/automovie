import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Range } from "@automovie/human";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { MeetingFrames } from "./MeetingFrames";
import { prepareReach } from "./prepareReach";

const up = { x: 0, y: 1, z: 0 };
const forward = { x: 0, y: 0, z: 1 };

/** Across an arm the fingers follow its circumference. A mutual palm clasp
 * meets at the reach-weighted midpoint between both shoulders throughout the
 * shared window, with opposed palm normals and upright thumbs.
 */
export function preparePartnerGrip(
  context: IGoalContext, meetings: MeetingFrames, row: Reader.IAction,
  grip: Extract<IHumanAction.Part, { type: "gripOn" }>["props"],
): IAutoMovieResult<{ arm: IGoalTrack; contact: Reader.IContact }, IAutoMovieCompilerFinding, null> {
  const { side, target, start, time, release, back } = grip;
  const partner = target.entity;
  const palm = side === "left" ? "palmLeft" as const : "palmRight" as const;
  if (!partner || partner === row.performer || target.type !== "site" ||
      (target.site !== palm && target.site !== "upperArmLeft" && target.site !== "upperArmRight") ||
      grip.take || grip.stages?.length || grip.along !== undefined || target.along || grip.offset ||
      grip.elbow || grip.digits || grip.beneath || grip.recourse?.length || grip.carrierRecourse?.length ||
      grip.arrive === "moving" || grip.place || grip.freedom || grip.grip || grip.use)
    return motionFailure("motion.grip", "service", partner ?? null,
      "a direct grip across the partner's upper arm or a same-side palm clasp",
      "This grip requires another contact or transfer law.");
  const clasp = target.site === palm;
  const upperArm = target.site === "upperArmLeft" || target.site === "upperArmRight"
    ? target.site : undefined;
  const begin = start === undefined ? row.entry : row.instants.find((item) => item.name === start)?.filmSecond;
  const arrival = row.instants.find((item) => item.name === time)?.filmSecond;
  const departure = row.instants.find((item) => item.name === release)?.filmSecond;
  const end = row.instants.find((item) => item.name === back)?.filmSecond;
  if (begin === undefined || arrival === undefined || departure === undefined || end === undefined ||
      !(begin < arrival && arrival < departure && departure < end))
    return motionFailure("motion.grip", "timing", time, "one approach, grip and withdrawal",
      "The partner grip requires a complete contact window.");
  const rig = context.rigs.get(row.performer);
  const thumb = `${side}ThumbMetacarpal` as const;
  const bone = rig?.skeleton?.bones.find((item) => item.bone === thumb);
  const extension = (bone?.constraint ?? Range[thumb])?.flexion?.min;
  if (!bone || extension === undefined || extension >= 0)
    return motionFailure("motion.grip", "reference", side, "an opposable thumb",
      "The partner grip needs a measured thumb base.");
  const collar = `${side}Shoulder` as const;
  const joint = rig?.skeleton?.bones.find((item) => item.bone === collar);
  const flexion = (joint?.constraint ?? Range[collar])?.flexion;
  const resolve = rig?.resolve;
  if (!joint || !flexion || !resolve || !rig?.skeleton)
    return motionFailure("motion.grip", "reference", side, "a measured shoulder and palm",
      "The gripping arm has no clavicle.");
  const skeleton = rig.skeleton.id;
  // Keep the shoulder halfway into its forward range, leaving room
  // to follow the returning arm as well as the pull.
  const spread = { bone: thumb, flexion: extension, abduction: 0, twist: 0 };
  const shoulder = { bone: collar, flexion: flexion.max / 2, abduction: 0, twist: 0 };
  if (clasp) {
    const site = rig.sites.get(palm);
    const otherRig = context.rigs.get(partner);
    const otherSite = otherRig?.sites.get(palm);
    if (!site || site.bone !== `${side}Hand` || !otherSite || otherSite.bone !== `${side}Hand`)
      return motionFailure("motion.grip", "reference", palm, "two measured same-side palms",
        "The mutual clasp needs both palm sites.");
    const first = row.performer < partner ? row.performer : partner;
    const second = row.performer < partner ? partner : row.performer;
    const isFirst = row.performer === first;
    const wristOf = Rigid.prepareParent(site.frame);
    const rest = Sampling.prepareMinimumJerk();
    const handIdx = Index[`${side}Hand`];
    const elbowIdx = Index[`${side}LowerArm`];
    const upperIdx = Index[`${side}UpperArm`];
    // Split the thumb root angle so the two opposed palms clear each other.
    let thumbTurn = Q.identity();
    if (bone.parent === site.bone) {
      const { x, z } = Rigid.prepareRelative(site.frame)({
        position: bone.rest.translation, rotation: site.frame.rotation,
      }).position;
      if (x !== 0) thumbTurn = Q.prepareAxisAngle(up)(Math.atan(z / x) * 0.5 / Q.DEG2RAD);
    }
    function spanOf(id: string, instant: Reader.IInstant) {
      const actor = context.base(id, instant);
      const pSite = context.rigs.get(id)?.sites.get(palm);
      const u = actor?.bones?.[upperIdx], e = actor?.bones?.[elbowIdx], w = actor?.bones?.[handIdx];
      if (!actor || !pSite || !u || !e || !w) return undefined;
      const world = Rigid.preparePoint(actor.root);
      const span = V.distance(u.worldPosition, e.worldPosition) +
        V.distance(e.worldPosition, w.worldPosition) + V.length(pSite.frame.position);
      return { origin: world(u.worldPosition), span };
    }
    function meetFrame(instant: Reader.IInstant): Frame | undefined {
      const a = spanOf(first, instant), b = spanOf(second, instant);
      if (!a || !b || !(a.span > 0 && b.span > 0)) return undefined;
      const line = V.subtract(b.origin, a.origin);
      const dist = V.length(line);
      const total = a.span + b.span;
      if (!(dist > 0 && dist <= total && Number.isFinite(dist + total))) return undefined;
      const unit = V.scale(line, 1 / dist);
      let position = V.prepareLerp(a.origin, b.origin)(a.span / total);
      const perp = V.addScaled({ x: 0, y: -1, z: 0 }, unit, unit.y);
      const perpLen = V.length(perp);
      if (perpLen > 1e-6) {
        const drop = Math.min(
          0.25,
          Math.sqrt(Math.max(0, (0.92 * a.span) ** 2 - (dist * a.span / total) ** 2)),
          Math.sqrt(Math.max(0, (0.92 * b.span) ** 2 - (dist * b.span / total) ** 2)),
        );
        position = V.addScaled(position, V.scale(perp, 1 / perpLen), drop);
      }
      const lateral = V.cross(up, unit);
      const normalAxis = V.length(lateral) > 1e-6 ? lateral : { x: 1, y: 0, z: 0 };
      const palmNormal = side === "right" ? normalAxis : V.scale(normalAxis, -1);
      const firstRot = Rotation.aimPlane(up, forward, palmNormal, unit, 0);
      const aligned = isFirst ? firstRot : Q.multiply(firstRot, { x: 1, y: 0, z: 0, w: 0 });
      return wristOf({ position, rotation: Q.multiply(aligned, thumbTurn) });
    }
    function restWrist(instant: Reader.IInstant): Frame | undefined {
      const actor = context.base(row.performer, instant);
      const w = actor?.bones?.[handIdx];
      return actor && w ? Rigid.prepareCompose(actor.root)(Rigid.bone(w)) : undefined;
    }
    return { success: true, value: {
      arm: {
        performer: row.performer, action: row.action, limb: `${side}Arm`,
        start: begin, end: Math.min(end, row.interval.end), bearing: true,
        freeArm: { collar: true, thumb: true, arrival, release: departure,
          base: (instant) => context.base(row.performer, instant) },
        at(instant, owner) {
          const t = instant.filmSecond;
          let targetFrame: Frame | undefined;
          let touch = false;
          if (t >= arrival && t <= departure) {
            targetFrame = meetFrame(instant);
            touch = true;
          } else if (t < arrival) {
            const from = restWrist({ filmSecond: begin });
            const to = meetFrame({ filmSecond: arrival });
            if (from && to) {
              const s = rest.share(Math.max(0, Math.min(1, (t - begin) / (arrival - begin))));
              targetFrame = {
                position: V.prepareLerp(from.position, to.position)(s),
                rotation: Q.prepareSlerp(from.rotation, to.rotation)(s),
              };
            }
          } else {
            const from = meetFrame({ filmSecond: departure, side: "left" });
            const to = restWrist({ filmSecond: end, side: "left" });
            if (from && to) {
              const s = rest.share(Math.max(0, Math.min(1, (t - departure) / (end - departure))));
              targetFrame = {
                position: V.prepareLerp(from.position, to.position)(s),
                rotation: Q.prepareSlerp(from.rotation, to.rotation)(s),
              };
            }
          }
          if (!targetFrame) return motionFailure("motion.grip", "reach", row.performer,
            "two reachable shoulders on the clasp window", "The partners are out of mutual arm reach.");
          const elbow = owner.bones?.[elbowIdx];
          if (!elbow) return motionFailure("motion.grip", "reference", palm,
            "a posed elbow", "The clasp has no measured bend plane.");
          const base = owner.motion?.pose ?? { skeleton, root: null, joints: [] };
          const pose = { ...base, joints: [...base.joints.filter((item) => item.bone !== collar && item.bone !== thumb), shoulder, spread] };
          return { success: true, value: {
            point: targetFrame.position, rotation: targetFrame.rotation,
            bend: Rigid.preparePoint(owner.root)(elbow.worldPosition),
            contact: site.frame.position, reach: "exact",
            ...(touch ? { touch: true as const } : {}),
            fitted: { pose, bones: resolve(pose) },
          } };
        },
      },
      contact: {
        performer: row.performer, action: row.action, part: `${side}Hand`,
        start: arrival, end: departure, kind: "grip", counterpart: partner,
        region: palm,
        support: { kind: "person", subject: partner, type: "region", region: palm },
      },
    } };
  }
  // Open the web between thumb and index while the palm bears across
  // the arm. Rolling the wrist by the opposite angle preserves the
  // extended thumb's direction as the fingers turn onto the cylinder.
  const rotation = Q.multiply(Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-extension),
    Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(side === "right" ? 90 : -90));
  const result = prepareReach(context, meetings, row, {
    side, start, back, stages: [{
      type: "goal", start: time, end: release, touch: true,
      goal: { effector: { type: "hand", side, surface: "palm" }, target, align: "contact",
        offset: { position: { x: 0, y: 0, z: 0 }, rotation }, track: "live", delay: 0 },
    }],
  });
  if (!result.success) return result;
  return { success: true, value: {
    arm: {
      ...result.value, bearing: true,
      freeArm: { collar: true, thumb: true, arrival, release: departure, base: (instant) => context.base(row.performer, instant) },
      at(instant, owner) {
        const goal = result.value.at(instant, owner);
        if (!goal.success || !goal.value) return goal;
        const base = owner.motion?.pose ?? { skeleton, root: null, joints: [] };
        const pose = { ...base, joints: [...base.joints.filter((item) => item.bone !== collar && item.bone !== thumb), shoulder, spread] };
        return { success: true, value: { ...goal.value, fitted: { pose, bones: resolve(pose) } } };
      },
    },
    contact: {
      performer: row.performer, action: row.action, part: `${side}Hand`,
      start: arrival, end: departure, kind: "grip", counterpart: partner,
      region: palm,
      support: { kind: "person", subject: partner, type: "region", region: upperArm! },
    },
  } };
}
