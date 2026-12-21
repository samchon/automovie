import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Range } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { openPalmThumb } from "../human-hand/openPalmThumb";
import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { MeetingFrames } from "./MeetingFrames";
import { meetingPalm } from "./meetingPalm";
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
  actions: readonly IHumanAction[],
): IAutoMovieResult<{ arm: IGoalTrack; contact: Reader.IContact }, IAutoMovieCompilerFinding, null> {
  const { side, target, start, time, release, back } = grip;
  const partner = target.entity;
  const palm = side === "left" ? "palmLeft" as const : "palmRight" as const;
  if (!partner || partner === row.performer || target.type !== "site" ||
      grip.take || grip.stages?.length || grip.along !== undefined || target.along || grip.offset ||
      grip.elbow || grip.digits || grip.beneath || grip.recourse?.length || grip.carrierRecourse?.length ||
      grip.arrive === "moving" || grip.place || grip.freedom || grip.grip || grip.use)
    return motionFailure("motion.grip", "service", partner ?? null,
      "a direct grip on a declared partner site or a same-side palm clasp",
      "This grip requires another contact or transfer law.");
  const clasp = target.site === palm;
  const otherRig = context.rigs.get(partner);
  const partnerSite = otherRig?.sites.get(target.site);
  if (!otherRig || !partnerSite)
    return motionFailure("motion.grip", "reference", target.site, "a measured partner target site",
      "The partner target site is missing.");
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
    const otherSite = otherRig.sites.get(palm);
    if (!site || site.bone !== `${side}Hand` || !otherSite || otherSite.bone !== `${side}Hand`)
      return motionFailure("motion.grip", "reference", palm, "two measured same-side palms",
        "The mutual clasp needs both palm sites.");
    const first = row.performer < partner ? row.performer : partner;
    const second = row.performer < partner ? partner : row.performer;
    const isFirst = row.performer === first;
    const rest = Sampling.prepareMinimumJerk();
    const handIdx = Index[`${side}Hand`];
    const elbowIdx = Index[`${side}LowerArm`];
    const upperIdx = Index[`${side}UpperArm`];
    const firstRig = context.rigs.get(first);
    const secondRig = context.rigs.get(second);
    const firstSite = firstRig?.sites.get(palm);
    const secondSite = secondRig?.sites.get(palm);
    const firstTurn = meetingPalm(Q.identity(), false, side, firstRig);
    const secondTurn = meetingPalm(Q.identity(), false, side, secondRig);
    const firstFit = firstRig ? prepareLimbFit(firstRig, `${side}Arm`) : null;
    const secondFit = secondRig ? prepareLimbFit(secondRig, `${side}Arm`) : null;
    const firstWristOf = firstSite ? Rigid.prepareParent(firstSite.frame) : undefined;
    const secondWristOf = secondSite ? Rigid.prepareParent(secondSite.frame) : undefined;
    function spanOf(id: string, instant: Reader.IInstant) {
      const actor = context.base(id, instant);
      const pSite = context.rigs.get(id)?.sites.get(palm);
      const u = actor?.bones?.[upperIdx], e = actor?.bones?.[elbowIdx], w = actor?.bones?.[handIdx];
      if (!actor || !pSite || !u || !e || !w) return undefined;
      const world = Rigid.preparePoint(actor.root);
      const upper: number = V.distance(u.worldPosition, e.worldPosition);
      const lower: number = V.distance(e.worldPosition, w.worldPosition);
      const span: number = upper + lower + V.length(pSite.frame.position);
      return { origin: world(u.worldPosition), span, upper };
    }
    function meetAtDrop(instant: Reader.IInstant, dropShare: number, forFirst: boolean): Frame | undefined {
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
      if (!(perpLen > 0)) return undefined;
      // In the plane normal to the shoulder line, Pythagoras gives
      // the largest common drop. The joint fit checks the offset wrist.
      const cap: number = Math.min(a.span, b.span) * Math.sqrt(Math.max(0, 1 - (dist / total) ** 2));
      position = V.addScaled(position, perp, dropShare * cap / perpLen);
      const normalAxis = V.cross(up, unit);
      const palmNormal = side === "right" ? normalAxis : V.scale(normalAxis, -1);
      const firstRot = Rotation.aimPlane(up, forward, palmNormal, unit, 0);
      const aligned = forFirst ? firstRot : Q.multiply(firstRot, { x: 1, y: 0, z: 0, w: 0 });
      const toWrist = forFirst ? firstWristOf : secondWristOf;
      return toWrist?.({ position, rotation: Q.multiply(aligned, forFirst ? firstTurn : secondTurn) });
    }
    // Both roles use the same fraction of the moving reach envelope.
    const clearedThumb = openPalmThumb(rig, side);
    const thumbJoints = clearedThumb ?? [spread];
    // Both roles must see the same changes of posture, including events
    // declared only by the partner. Include peak-speed midpoints as well.
    const events = new Set<number>([arrival, departure, arrival + (departure - arrival) / 2]);
    for (const { row: other } of actions) {
      if (other.performer !== first && other.performer !== second) continue;
      for (const { filmSecond } of other.instants)
        if (filmSecond > arrival && filmSecond < departure) events.add(filmSecond);
    }
    const checkInstants: Reader.IInstant[] = [];
    for (const filmSecond of [...events].sort((a, b) => a - b)) {
      const previous = checkInstants.at(-1);
      if (previous) checkInstants.push({ filmSecond: previous.filmSecond + (filmSecond - previous.filmSecond) / 2 });
      checkInstants.push(filmSecond === departure ? { filmSecond, side: "left" } : { filmSecond });
    }
    interface ITrunkKey {
      readonly time: number;
      readonly spine: number;
      readonly chest: number;
    }
    function solveTrunkCurve(
      id: string,
      forFirst: boolean,
      dropShare: number,
      fit: ReturnType<typeof prepareLimbFit>,
      r: typeof rig,
      pSite: typeof site,
    ): readonly ITrunkKey[] | undefined {
      if (!fit || !r?.skeleton || !r.resolve || !pSite) return undefined;
      const pPos = pSite.frame.position;
      const skelId = r.skeleton.id;
      const resFn = r.resolve;
      const spineRec = r.skeleton.bones.find((b) => b.bone === "spine");
      const chestRec = r.skeleton.bones.find((b) => b.bone === "chest");
      const spineTwist = (spineRec?.constraint ?? Range.spine)?.twist;
      const chestTwist = (chestRec?.constraint ?? Range.chest)?.twist;
      const clavicle = r.skeleton.bones.find((item) => item.bone === collar);
      const baseThumb = r.skeleton.bones.find((item) => item.bone === thumb);
      const protraction = (clavicle?.constraint ?? Range[collar])?.flexion?.max;
      const opening = (baseThumb?.constraint ?? Range[thumb])?.flexion?.min;
      if (!clavicle || !baseThumb || protraction === undefined || opening === undefined) return;
      const raised = { ...shoulder, flexion: protraction / 2 };
      const tJoints = openPalmThumb(r, side) ?? [{ ...spread, flexion: opening }];
      const baseSet = new Set<Bone>([collar, ...tJoints.map((j) => j.bone), "spine", "chest"]);
      const signs = side === "right" ? [-1, 1] as const : [1, -1] as const;
      const keys: ITrunkKey[] = [];
      for (const instant of checkInstants) {
        const actor = context.base(id, instant);
        const targetFrame = meetAtDrop(instant, dropShare, forFirst);
        if (!actor?.bones || !targetFrame) return undefined;
        const base = actor.motion?.pose ?? { skeleton: skelId, root: null, joints: [] };
        const prevSpine = base.joints.find((b) => b.bone === "spine");
        const prevChest = base.joints.find((b) => b.bone === "chest");
        const otherJoints = base.joints.filter((j) => !baseSet.has(j.bone));
        const fitsTwist = (spineVal: number, chestVal: number): boolean => {
          const nextJoints: IAutoMovieJointPose[] = [
            ...otherJoints,
            raised,
            ...tJoints,
            ...(spineVal !== 0 || prevSpine ? [{
              bone: "spine" as const,
              flexion: prevSpine?.flexion ?? 0,
              abduction: prevSpine?.abduction ?? 0,
              twist: spineVal,
            }] : []),
            ...(chestVal !== 0 || prevChest ? [{
              bone: "chest" as const,
              flexion: prevChest?.flexion ?? 0,
              abduction: prevChest?.abduction ?? 0,
              twist: chestVal,
            }] : []),
          ];
          const nextPose = { ...base, joints: nextJoints };
          const nextBones = resFn(nextPose);
          const el = nextBones[elbowIdx];
          if (!el) return false;
          return fit(actor.root, nextPose, nextBones, {
            point: targetFrame.position, rotation: targetFrame.rotation,
            bend: Rigid.preparePoint(actor.root)(el.worldPosition),
            contact: pPos, reach: "exact",
          }, row.action).success;
        };
        if (fitsTwist(prevSpine?.twist ?? 0, prevChest?.twist ?? 0)) {
          keys.push({ time: instant.filmSecond, spine: prevSpine?.twist ?? 0, chest: prevChest?.twist ?? 0 });
          continue;
        }
        if (!spineTwist || !chestTwist) return undefined;
        // Recruit spine and chest in proportion to their remaining
        // twist ranges. Bisect a successful excursion until the residual
        // arc at the hand is within the film site tolerance.
        const spineBase: number = prevSpine?.twist ?? 0;
        const chestBase: number = prevChest?.twist ?? 0;
        const pivot = actor.bones[Index.spine];
        if (!pivot) return undefined;
        const radius: number = V.distance(Rigid.preparePoint(actor.root)(pivot.worldPosition), targetFrame.position);
        let found: ITrunkKey | undefined;
        let best: number = Infinity;
        for (const sign of signs) {
          const axis = sign > 0 ? "max" : "min";
          const ds: number = spineTwist[axis] - spineBase;
          const dc: number = chestTwist[axis] - chestBase;
          const excursion: number = Math.abs(ds) + Math.abs(dc);
          if (!(excursion > 0)) continue;
          let hi: number = Math.min(1, best / excursion);
          let lo: number = 0;
          const fits = (share: number): boolean =>
            fitsTwist(spineBase + ds * share, chestBase + dc * share);
          if (!fits(hi)) continue;
          while ((hi - lo) * excursion * Q.DEG2RAD * radius > Film.FILM_SITE) {
            const middle: number = (lo + hi) / 2;
            if (middle === lo || middle === hi) break;
            if (fits(middle)) hi = middle;
            else lo = middle;
          }
          best = hi * excursion;
          found = { time: instant.filmSecond, spine: spineBase + ds * hi, chest: chestBase + dc * hi };
        }
        if (!found) return undefined;
        keys.push(found);
      }
      return keys;
    }
    let claspDropShare: number | undefined;
    let trunkCurve: readonly ITrunkKey[] = [];
    // A rig without a spine has no trunk recourse. Its unassisted goal
    // stays on the shoulder line and is checked by the ordinary limb fit.
    if (!firstRig?.parents.has("spine") || !secondRig?.parents.has("spine")) {
      claspDropShare = 0;
    } else if (firstFit && secondFit && firstSite && secondSite) {
      let bestCost = Infinity;
      const a = spanOf(first, checkInstants[0]!);
      const b = spanOf(second, checkInstants[0]!);
      if (!a || !b) return motionFailure("motion.grip", "reference", palm,
        "two measured arms", "The clasp needs a shoulder, elbow and wrist on each participant.");
      // Start at a hanging upper arm's measured drop, then test the
      // midpoint and endpoints of the geometric envelope.
      const separation: number = V.distance(a.origin, b.origin);
      const cap: number = Math.min(a.span, b.span) *
        Math.sqrt(Math.max(0, 1 - (separation / (a.span + b.span)) ** 2));
      const preferred: number = cap > 0 ? Math.min(1, (a.upper + b.upper) / (2 * cap)) : 0;
      for (const cand of new Set([preferred, 0.5, 0, 1])) {
        const aCurve = solveTrunkCurve(first, true, cand, firstFit, firstRig, firstSite);
        if (!aCurve) continue;
        const bCurve = solveTrunkCurve(second, false, cand, secondFit, secondRig, secondSite);
        if (!bCurve) continue;
        const twistCost =
          aCurve.reduce((s, k) => Math.max(s, Math.abs(k.spine) + Math.abs(k.chest)), 0) +
          bCurve.reduce((s, k) => Math.max(s, Math.abs(k.spine) + Math.abs(k.chest)), 0);
        if (twistCost < bestCost) {
          bestCost = twistCost;
          claspDropShare = cand;
          trunkCurve = isFirst ? aCurve : bCurve;
          if (twistCost === 0) break;
        }
      }
    }
    if (claspDropShare === undefined) return motionFailure("motion.grip", "reach", palm,
      "a common clasp within both joint ranges", "No tested clasp path fits both participants.");
    const selectedDrop: number = claspDropShare;
    const tBegin = begin, tArrival = arrival, tDeparture = departure, tEnd = end;
    const usesTrunk = trunkCurve.some((k) => k.spine !== 0 || k.chest !== 0);
    function sampleTrunk(t: number): { spine: number; chest: number } {
      if (!usesTrunk || !trunkCurve.length) return { spine: 0, chest: 0 };
      const firstKey = trunkCurve[0]!;
      const lastKey = trunkCurve[trunkCurve.length - 1]!;
      if (t <= tArrival) {
        const s = rest.share(Math.max(0, Math.min(1, (t - tBegin) / (tArrival - tBegin))));
        return { spine: firstKey.spine * s, chest: firstKey.chest * s };
      }
      if (t >= tDeparture) {
        const s = 1 - rest.share(Math.max(0, Math.min(1, (t - tDeparture) / (tEnd - tDeparture))));
        return { spine: lastKey.spine * s, chest: lastKey.chest * s };
      }
      for (let i = 0; i + 1 < trunkCurve.length; ++i) {
        const a = trunkCurve[i]!, b = trunkCurve[i + 1]!;
        if (t <= b.time) {
          const u = b.time > a.time ? rest.share(Math.max(0, Math.min(1, (t - a.time) / (b.time - a.time)))) : 0;
          return {
            spine: a.spine + (b.spine - a.spine) * u,
            chest: a.chest + (b.chest - a.chest) * u,
          };
        }
      }
      return { spine: lastKey.spine, chest: lastKey.chest };
    }
    function meetFrame(instant: Reader.IInstant): Frame | undefined {
      return meetAtDrop(instant, selectedDrop, isFirst);
    }
    function restWrist(instant: Reader.IInstant): Frame | undefined {
      const actor = context.base(row.performer, instant);
      const w = actor?.bones?.[handIdx];
      return actor && w ? Rigid.prepareCompose(actor.root)(Rigid.bone(w)) : undefined;
    }
    const extraBones = new Set<Bone>([
      ...thumbJoints.map((j) => j.bone),
      ...(usesTrunk ? (["spine", "chest"] as const) : []),
    ]);
    return { success: true, value: {
      arm: {
        performer: row.performer, action: row.action, limb: `${side}Arm`,
        start: begin, end: Math.min(end, row.interval.end), bearing: true,
        freeArm: { collar: true, digits: extraBones, arrival, release: departure,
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
          const base = owner.motion?.pose ?? { skeleton, root: null, joints: [] };
          const trunk = sampleTrunk(t);
          const prevSpine = base.joints.find((b) => b.bone === "spine");
          const prevChest = base.joints.find((b) => b.bone === "chest");
          const pose = {
            ...base,
            joints: [
              ...base.joints.filter((item) => item.bone !== collar && !extraBones.has(item.bone)),
              shoulder,
              ...thumbJoints,
              ...(usesTrunk ? [
                {
                  bone: "spine" as const,
                  flexion: prevSpine?.flexion ?? 0,
                  abduction: prevSpine?.abduction ?? 0,
                  twist: trunk.spine,
                },
                {
                  bone: "chest" as const,
                  flexion: prevChest?.flexion ?? 0,
                  abduction: prevChest?.abduction ?? 0,
                  twist: trunk.chest,
                },
              ] : []),
            ],
          };
          const resolved = resolve(pose);
          const elbow = resolved[elbowIdx];
          if (!elbow) return motionFailure("motion.grip", "reference", palm,
            "a posed elbow", "The clasp has no measured bend plane.");
          return { success: true, value: {
            point: targetFrame.position, rotation: targetFrame.rotation,
            bend: Rigid.preparePoint(owner.root)(elbow.worldPosition),
            contact: site.frame.position, reach: "exact",
            ...(touch ? { touch: true as const } : {}),
            fitted: { pose, bones: resolved },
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
      support: { kind: "person", subject: partner, type: "bone", bone: partnerSite.bone },
    },
  } };
}
