import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import {
  AutoMovieHumanDefaultHumanoidRom as Range,
  AutoMovieHumanoidRestFrame as Rest,
} from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareArmPath } from "../human-action/prepareArmPath";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { openPalmThumb } from "../human-hand/openPalmThumb";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { IPreparedGoals } from "./IPreparedGoals";
import { handSite } from "./handSite";
import { prepareDrape } from "./prepareDrape";

const up = { x: 0, y: 1, z: 0 };
const front = { x: 0, y: 0, z: 1 };
/** Resolve the leader first. Both sides read one arm solution on the same gait. */
export function prepareLinkedWalk(
  context: IGoalContext,
  actions: readonly IHumanAction[],
): IAutoMovieResult<IPreparedGoals, IAutoMovieCompilerFinding, null> {
  const arms: IGoalTrack[] = [];
  const contacts: Reader.IContact[] = [];
  const consumed = new Set<IHumanAction.Part>();
  const { rigs } = context;
  // The two forearms and four receiving hands depend on the same three
  // independent base poses. Keep only the current instant of each actor.
  const samples = new Map<string, { time: number; side: Reader.IInstant["side"]; actor: Reader.ISubject }>();
  function base(id: string, instant: Reader.IInstant) {
    const sample = samples.get(id);
    const { filmSecond: time, side } = instant;
    if (sample && sample.time === time && sample.side === side)
      return sample.actor;
    const actor = context.base(id, instant);
    if (actor) samples.set(id, { time, side, actor });
    return actor;
  }
  const { share } = Sampling.prepareMinimumJerk();
  for (const { row, parts, travel } of actions) for (const part of parts) {
    if (part.type !== "meetingLink" || part.props.role !== "lead" ||
        !part.props.holds.some((hold) => hold.effector.type === "forearm")) continue;
    context.visit?.(row);
    const { performer, action } = row;
    const { partner, holds, start, end } = part.props;
    const first = holds[0]!;
    const from = row.instants.find(
      (instant) => instant.name === start,
    )?.filmSecond;
    const until = row.instants.find(
      (instant) => instant.name === end,
    )?.filmSecond;
    const failure = (kind: string, reason: string) => motionFailure(
      "motion.link",
      kind,
      partner,
      "one reciprocal forearm, wrist and back support on a shared gait",
      reason,
      [action, partner],
    );
    if (!travel || holds.length !== 1 || first.kind !== "bear" || first.effector.type !== "forearm" ||
        (first.on.entity !== undefined &&
          first.on.entity !== partner) || first.on.along ||
        part.props.compliance || part.props.delay || from === undefined || until === undefined ||
        row.entry >= from || from >= until || until >= row.interval.end)
      return failure("service", "The drape needs an approach, a walking hold and a withdrawal.");
    const matches = actions.filter((
      { row: other, parts: candidates, travel: gait },
    ) =>
      other.performer === partner && gait && candidates.some((item) => item.type === "meetingLink" &&
        item.props.role === "follow" && item.props.partner === performer && item.props.anchor === action));
    const companion = matches[0];
    const link = companion?.parts.find((item): item is Link => item.type === "meetingLink" &&
      item.props.role === "follow" && item.props.partner === performer && item.props.anchor === action);
    if (!companion || matches.length !== 1 || !link || link.props.holds.length !== 2 || consumed.has(link) ||
        companion.row.instants.find((item) => item.name === link.props.start)?.filmSecond !== from ||
        companion.row.instants.find((item) => item.name === link.props.end)?.filmSecond !== until ||
        companion.row.entry >= from || until >= companion.row.interval.end)
      return failure("timing", "The follower does not share the lead's contact window.");
    const side = first.effector.side;
    const seatSite = first.on.site;
    const region = side === "left" ? "forearmLeft" : "forearmRight";
    const wrist = side === "left" ? "wristLeft" : "wristRight";
    const rig = rigs.get(performer);
    const other = rigs.get(partner);
    const actor = base(performer, { filmSecond: from });
    const helper = base(partner, { filmSecond: from });
    const seat = helper?.bones &&
      other &&
      rigSite(other, helper.bones, seatSite);
    const seatSpec = other?.sites.get(seatSite);
    if (
      !rig?.resolve ||
      !rig.skeleton ||
      !actor ||
      !other ||
      !helper ||
      !seat ||
      !seatSpec
    )
      return failure("reference", "The walking pair has no measured bearing site.");
    const resolve = rig.resolve;
    const leadSkel = rig.skeleton;
    const skeleton = leadSkel.id;
    const leadRig = rig;
    const helperRig = other;
    const seatWorld = Rigid.prepareCompose(helper.root)(seat);
    const drape = prepareDrape(leadRig, side, actor, seatWorld, {
      rig: helperRig,
      actor: helper,
    });
    const rest = drape?.(Rigid.prepareRelative(actor.root)(seatWorld));
    if (!drape || !rest)
      return failure("reach", "The forearm cannot bear on the declared site within joint range.");
    const read = prepareHold(
      base,
      performer,
      partner,
      drape,
      seat,
      from,
      until,
      rest,
    );
    const upper = `${side}UpperArm` as const;
    const lower = `${side}LowerArm` as const;
    const hand = `${side}Hand` as const;
    const shoulderBone = `${side}Shoulder` as const;
    // Solve a within-ROM elevated staging pose for the leader's draped arm
    // against the partner's solids so the forearm lifts over the shoulder
    // rather than sweeping through the partner's torso during approach/exit.
    function solveDrapeStage(
      entryInstant: Reader.IInstant,
      contactInstant: Reader.IInstant,
    ) {
      const leadGeo = leadRig.geometry ?? leadRig.segments ?? leadRig.profile;
      const helperGeo = helperRig.geometry ??
        helperRig.segments ??
        helperRig.profile;
      const entryActor = base(performer, entryInstant);
      const contactActor = base(performer, contactInstant);
      const helperAt = base(partner, contactInstant);
      const hold = read(contactInstant);
      if (
        !leadGeo ||
        !helperGeo ||
        !entryActor?.bones ||
        !contactActor?.bones ||
        !helperAt?.bones ||
        !hold
      )
        return undefined;
      const pairCheck = preparePairs(leadGeo, helperGeo);
      const selfCheck = preparePairs(leadGeo, null);
      const helperFrames = new Map<string, Frame>();
      const placeHelper = Rigid.prepareCompose(helperAt.root);
      for (const seg of helperGeo.segments) {
        if (!seg.shapes.length) continue;
        const b = helperAt.bones[Index[seg.bone as Bone]];
        if (b) helperFrames.set(seg.bone, placeHelper(Rigid.bone(b)));
      }
      const leadSlots = leadGeo.segments.filter((s) => s.shapes.length)
        .map(({ bone }) => ({ bone, index: Index[bone as Bone] }));
      const leadArmSlots = leadSlots.filter(({ bone }) =>
        bone.startsWith(side),
      );
      const leadFrames = new Map<string, Frame>();
      const placeLead = Rigid.prepareCompose(contactActor.root);
      for (const { bone, index } of leadSlots) {
        const b = contactActor.bones[index];
        if (b) leadFrames.set(bone, placeLead(Rigid.bone(b)));
      }
      const basePose = entryActor.motion?.pose ??
        { skeleton, root: null, joints: [] };
      const baseOther = basePose.joints.filter(
        ({ bone }) => bone !== shoulderBone && bone !== upper && bone !== lower,
      );
      const sideSign = side === "left" ? 1 : -1;
      const evalJoints = (armJoints: readonly IAutoMovieJointPose[]) => {
        const bones = resolve({
          ...basePose,
          joints: [...baseOther, ...armJoints],
        });
        for (const { bone, index } of leadArmSlots) {
          const b = bones[index];
          if (b) leadFrames.set(bone, placeLead(Rigid.bone(b)));
        }
        const tipBone = bones[Index[hand]];
        // Keep the raising draped arm on its own lateral side of the torso so
        // left and right draped arms never cross in front of the chest.
        const midline = tipBone && tipBone.worldPosition.x * sideSign < Film.FILM_SELF
          ? Film.FILM_SELF - tipBone.worldPosition.x * sideSign
          : 0;
        return Math.max(pairCheck(leadFrames, helperFrames)?.depth ?? 0, selfCheck(leadFrames, leadFrames)?.depth ?? 0) +
          midline;
      };
      const lerpJoints = (
        a: readonly IAutoMovieJointPose[],
        b: readonly IAutoMovieJointPose[],
        u: number,
      ) =>
        b.map((jb) => {
          const ja = a.find((v) => v.bone === jb.bone);
          const axis = (k: "flexion" | "abduction" | "twist") => {
            const x = ja?.[k] ?? Rest[jb.bone]?.[k]?.neutral ?? 0;
            return x + ((jb[k] ?? Rest[jb.bone]?.[k]?.neutral ?? 0) - x) * u;
          };
          return {
            bone: jb.bone,
            flexion: axis("flexion"),
            abduction: axis("abduction"),
            twist: axis("twist"),
          };
        });
      const srcArm = hold.joints.map((j) => {
        const s = basePose.joints.find((v) => v.bone === j.bone);
        return {
          bone: j.bone,
          flexion: s?.flexion ?? Rest[j.bone]?.flexion?.neutral ?? 0,
          abduction: s?.abduction ?? Rest[j.bone]?.abduction?.neutral ?? 0,
          twist: s?.twist ?? Rest[j.bone]?.twist?.neutral ?? 0,
        };
      });
      const limit = Film.FILM_SELF - Film.FILM_REFINEMENT;
      let directWorst = 0;
      for (let k = 1; k < 8; ++k)
        directWorst =
          Math.max(directWorst, evalJoints(lerpJoints(srcArm, hold.joints, k / 8)));
      if (directWorst <= limit) return undefined;
      const upperRec = leadSkel.bones.find((b) => b.bone === upper);
      const lowerRec = leadSkel.bones.find((b) => b.bone === lower);
      const upperRom = upperRec?.constraint ?? Range[upper];
      const lowerRom = lowerRec?.constraint ?? Range[lower];
      if (!upperRom?.flexion || !upperRom.abduction || !lowerRom?.flexion)
        return undefined;
      const scanUpper = Rom.prepareScanJointRom(upper, upperRom);
      const scanLower = Rom.prepareScanJointRom(lower, lowerRom);
      const okRom = (
        scan: ReturnType<typeof Rom.prepareScanJointRom>,
        j: IAutoMovieJointPose,
      ) => {
        let ok = true;
        scan(j, (_a, _v, excess) => {
          if (excess > Rom.ROM_TOLERANCE) ok = false;
        });
        return ok;
      };
      const tCollar = hold.joints.find((j) => j.bone === shoulderBone);
      const tUp = hold.joints.find((j) => j.bone === upper);
      const tLo = hold.joints.find((j) => j.bone === lower);
      const flexions = jointCandidates(
        upperRom.flexion.min,
        upperRom.flexion.max,
        tUp?.flexion ?? 0,
      );
      const abductions = jointCandidates(
        upperRom.abduction.min,
        upperRom.abduction.max,
        tUp?.abduction ?? 0,
      );
      const elbows = jointCandidates(
        lowerRom.flexion.min,
        lowerRom.flexion.max,
        tLo?.flexion ?? 0,
      );
      const candidates: { score: number; joints: IAutoMovieJointPose[] }[] = [];
      for (const fl of flexions) {
        for (const ab of abductions) {
          const uJ: IAutoMovieJointPose = {
            bone: upper,
            flexion: fl,
            abduction: ab,
            twist: (tUp?.twist ?? 0) * 0.5,
          };
          if (!okRom(scanUpper, uJ)) continue;
          for (const el of elbows) {
            const lJ: IAutoMovieJointPose = {
              bone: lower,
              flexion: el,
              abduction: 0,
              twist: (tLo?.twist ?? 0) * 0.5,
            };
            if (!okRom(scanLower, lJ)) continue;
            const cJ: IAutoMovieJointPose = {
              bone: shoulderBone,
              flexion: (tCollar?.flexion ?? 0) * 0.5,
              abduction: (tCollar?.abduction ?? 0) * 0.5,
              twist: 0,
            };
            const cand = [cJ, uJ, lJ];
            const s = evalJoints(cand);
            if (s < directWorst) candidates.push({ score: s, joints: cand });
          }
        }
      }
      const bezierJoints = (
        a: readonly IAutoMovieJointPose[],
        ctrl: readonly IAutoMovieJointPose[],
        b: readonly IAutoMovieJointPose[],
        u: number,
      ) => {
        const w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u;
        return b.map((jb) => {
          const ja = a.find((v) => v.bone === jb.bone);
          const jc = ctrl.find((v) => v.bone === jb.bone);
          const axis = (k: "flexion" | "abduction" | "twist") => {
            const n = Rest[jb.bone]?.[k]?.neutral ?? 0;
            return w0 * (ja?.[k] ?? n) + w1 * (jc?.[k] ?? n) + w2 * (jb[k] ?? n);
          };
          return {
            bone: jb.bone,
            flexion: axis("flexion"),
            abduction: axis("abduction"),
            twist: axis("twist"),
          };
        });
      };
      candidates.sort((a, b) => a.score - b.score);
      let best: IAutoMovieJointPose[] | undefined;
      let bestPath = directWorst;
      for (const cand of candidates) {
        let worst = 0;
        for (let k = 1; k < 10 && worst < bestPath; ++k) {
          worst =
            Math.max(worst, evalJoints(bezierJoints(srcArm, cand.joints, hold.joints, k / 10)));
        }
        if (worst < bestPath) {
          bestPath = worst;
          best = cand.joints;
          if (worst <= limit) break;
        }
      }
      return best;
    }
    const drapeIn = solveDrapeStage(
      { filmSecond: row.entry },
      { filmSecond: from },
    );
    const drapeOut = solveDrapeStage(
      { filmSecond: row.interval.end, side: "left" },
      { filmSecond: until, side: "left" },
    );
    arms.push({
      performer, action, limb: `${side}Arm`, start: row.entry, end: row.interval.end,
      bearing: true,
      at(instant, owner) {
        const t = instant.filmSecond;
        const hold = read(instant);
        if (!hold)
          return failure("reach", "The gait moved the shoulder beyond forearm reach.");
        const pose = owner.motion?.pose ?? { skeleton, root: null, joints: [] };
        const joints = pose.joints.filter(({ bone }) => bone !== shoulderBone && bone !== upper && bone !== lower);
        const blendArm = (
          ctrl: readonly IAutoMovieJointPose[] | undefined,
          u: number,
        ) => {
          const w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u;
          for (const joint of hold.joints) {
            if (u === 1) joints.push(joint);
            else {
              const src = pose.joints.find((v) => v.bone === joint.bone);
              const mid = ctrl?.find((v) => v.bone === joint.bone);
              const axis = (key: "flexion" | "abduction" | "twist") => {
                const n = Rest[joint.bone]?.[key]?.neutral ?? 0;
                const a = src?.[key] ?? n;
                const b = joint[key] ?? n;
                return mid ? w0 * a + w1 * (mid[key] ?? n) + w2 * b : a + (b - a) * u;
              };
              joints.push({ bone: joint.bone, flexion: axis("flexion"), abduction: axis("abduction"), twist: axis("twist") });
            }
          }
        };
        if (t < from)
          blendArm(drapeIn, share((t - row.entry) / (from - row.entry)));
        else if (t > until)
          blendArm(drapeOut, share((row.interval.end - t) / (row.interval.end - until)));
        else blendArm(undefined, 1);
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
    contacts.push({
      performer,
      action,
      start: from,
      end: until,
      part: lower,
      kind: "bear",
      region,
      counterpart: partner,
      support: {
        kind: "person",
        subject: partner,
        type: "bone",
        bone: seatSpec.bone,
      },
    });
    for (const { effector, kind, on } of link.props.holds) {
      const grip = kind === "grip";
      const targetSite = on.site;
      const onWrist = grip && targetSite === wrist;
      const targetSpec = leadRig.sites.get(targetSite);
      if ((!grip &&
        kind !== "bear") || effector.type !== "hand" || effector.surface !== (grip ? "grip" : "palm") ||
          !targetSpec || on.along || (on.entity !== undefined &&
            on.entity !== performer))
        return failure("reference", "The helper hold requires a measured hand surface on a declared partner site.");
      const pad = actor.bones && rigSite(leadRig, actor.bones, targetSite);
      if (!onWrist && !pad)
        return failure("reference", "Missing receiving partner surface.");
      const arm = effector.side;
      const material = helperRig.sites.get(handSite(arm, effector.surface));
      if (!material || material.bone !== `${arm}Hand`)
        return failure("reference", "Missing receiving hand surface.");
      const contactLocal = material.frame.position;
      const parent = Rigid.prepareParent(material.frame);
      const tangent = grip ? { x: arm === "left" ? -1 : 1, y: 0, z: 0 } : front;
      const follower = companion.row;
      const clearedThumb = !grip ? openPalmThumb(helperRig, arm) : undefined;
      const thumbBones = clearedThumb
        ? new Set(clearedThumb.map((j) => j.bone))
        : undefined;
      const helperResolve = helperRig.resolve;
      const helperSkel = helperRig.skeleton;
      const armUpper: Bone = `${arm}UpperArm`;
      const armLower: Bone = `${arm}LowerArm`;
      const armHand: Bone = `${arm}Hand`;
      // Solve the minimal in-plane back-palm rotation angle (from natural
      // forearm approach toward vertical/outward) that stays inside clinical
      // wrist ROM and keeps all distal hand solids on the helper's side of
      // the partner's sagittal midline.
      let backAngle = 0;
      let backBendLat = 0;
      if (!grip && pad && helperResolve && helperSkel) {
        const contactOwner = base(partner, { filmSecond: from });
        const leadAt = base(performer, { filmSecond: from });
        const helperGeo = helperRig.geometry ??
          helperRig.segments ??
          helperRig.profile;
        const leadGeo = leadRig.geometry ?? leadRig.segments ?? leadRig.profile;
        const fit = prepareLimbFit(helperRig, `${arm}Arm`);
        const src = contactOwner?.bones?.[Index[armUpper]];
        const elb = contactOwner?.bones?.[Index[armLower]];
        if (contactOwner?.bones && leadAt?.bones && fit && src && elb) {
          const origin = Rigid.preparePoint(contactOwner.root)(
            src.worldPosition,
          );
          const span = V.distance(src.worldPosition, elb.worldPosition);
          const pt = Rigid.prepareCompose(leadAt.root)(pad);
          const nrm = V.scale(Q.rotateVector(pt.rotation, up), -1);
          const rawPole = V.subtract(pt.position, origin);
          const proj = (v: typeof up) => V.subtract(
            v,
            V.scale(nrm, V.dot(v, nrm)),
          );
          const uRaw = proj(rawPole);
          const vRaw = proj(Q.rotateVector(contactOwner.root.rotation, up));
          const uLen = V.length(uRaw), vLen = V.length(vRaw);
          if (uLen > 1e-6 && vLen > 1e-6) {
            const uAxis = V.scale(uRaw, 1 / uLen);
            const vOrth = V.subtract(vRaw, V.scale(uAxis, V.dot(vRaw, uAxis)));
            const vOrthLen = V.length(vOrth);
            if (vOrthLen > 1e-6) {
              const vAxis = V.scale(vOrth, 1 / vOrthLen);
              const pairCheck = leadGeo &&
                helperGeo &&
                preparePairs(leadGeo, helperGeo);
              const leadFrames = new Map<string, Frame>();
              const placeLead = Rigid.prepareCompose(leadAt.root);
              for (const seg of leadGeo?.segments ?? []) {
                if (!seg.shapes.length) continue;
                const b = leadAt.bones[Index[seg.bone as Bone]];
                if (b) leadFrames.set(seg.bone, placeLead(Rigid.bone(b)));
              }
              const helperSlots = (helperGeo?.segments ?? []).filter((s) => s.shapes.length)
                .map(({ bone }) => ({ bone, index: Index[bone as Bone] }));
              const handSolids = (helperGeo?.segments ?? [])
                .filter((s) => s.bone.startsWith(arm) && /Hand|Thumb|Index|Middle|Ring|Little|LowerArm/.test(s.bone))
                .flatMap((s) => s.shapes.map((shape) => ({
                  index: Index[s.bone as Bone],
                  bounds: Physics.preparePhysicalShapeBounds(shape),
                })));
              const toLead = Rigid.prepareLocalPoint(leadAt.root);
              const toLeadFrame = Rigid.prepareRelative(leadAt.root);
              const sideSign = toLead(origin).x >= 0 ? 1 : -1;
              const placeHelper = Rigid.prepareCompose(contactOwner.root);
              const curPose = contactOwner.motion?.pose ??
                { skeleton: helperSkel.id, root: null, joints: [] };
              const basePose = clearedThumb && thumbBones
                ? {
                    ...curPose,
                    joints: [
                      ...curPose.joints.filter((j) => !thumbBones.has(j.bone)),
                      ...clearedThumb,
                    ],
                  }
                : curPose;
              const baseBones = clearedThumb && thumbBones
                ? helperResolve(basePose)
                : contactOwner.bones;
              const elbowDir = V.subtract(elb.worldPosition, src.worldPosition);
              const gaitSteps = 32;
              const gaitChecks = Array.from({ length: gaitSteps + 1 }, (_, k) =>
                k === gaitSteps
                  ? { filmSecond: until, side: "left" as const }
                  : { filmSecond: from + (until - from) * (k / gaitSteps) },
              ).map((inst) => {
                const o = base(partner, inst);
                const l = base(performer, inst);
                const s = o?.bones?.[Index[armUpper]];
                const e = o?.bones?.[Index[armLower]];
                if (!o?.bones || !l?.bones || !s || !e) return undefined;
                const cp = o.motion?.pose ?? { skeleton: helperSkel.id, root: null, joints: [] };
                const bp = clearedThumb && thumbBones
                  ? { ...cp, joints: [...cp.joints.filter((j) => !thumbBones.has(j.bone)), ...clearedThumb] }
                  : cp;
                const bb = clearedThumb && thumbBones ? helperResolve(bp) : o.bones;
                return {
                  owner: o, lead: l,
                  origin: Rigid.preparePoint(o.root)(s.worldPosition),
                  span: V.distance(s.worldPosition, e.worldPosition),
                  elbowDir: V.subtract(e.worldPosition, s.worldPosition),
                  pt: Rigid.prepareCompose(l.root)(pad),
                  basePose: bp, baseBones: bb,
                };
              });
              const helperFrames = new Map<string, Frame>();
              let bestPenalty = Infinity;
              const evaluatePose = (rad: number, latShift: number): number => {
                const dir = V.add(
                  V.scale(uAxis, Math.cos(rad)),
                  V.scale(vAxis, Math.sin(rad)),
                );
                const rot = Rotation.aimPlane(up, tangent, nrm, dir, 0);
                const poseFrame = parent({
                  position: pt.position,
                  rotation: rot,
                });
                const bend = V.add(
                  origin,
                  Q.rotateVector(contactOwner.root.rotation, {
                    x: elbowDir.x + latShift,
                    y: -span,
                    z: -span,
                  }),
                );
                const solved = fit(
                  contactOwner.root,
                  basePose,
                  baseBones,
                  {
                    point: poseFrame.position,
                    rotation: poseFrame.rotation,
                    contact: contactLocal,
                    bend,
                    reach: "exact",
                  },
                  follower.action,
                );
                if (!solved.success) return Infinity;
                for (const g of gaitChecks) {
                  if (!g) continue;
                  const gNrm = V.scale(Q.rotateVector(g.pt.rotation, up), -1);
                  const gProj = (v: typeof up) => V.subtract(
                    v,
                    V.scale(gNrm, V.dot(v, gNrm)),
                  );
                  const guRaw = gProj(V.subtract(g.pt.position, g.origin));
                  const gvRaw = gProj(
                    Q.rotateVector(g.owner.root.rotation, up),
                  );
                  const guLen = V.length(guRaw), gvLen = V.length(gvRaw);
                  if (guLen <= 1e-6 || gvLen <= 1e-6) return Infinity;
                  const gu = V.scale(guRaw, 1 / guLen);
                  const gvOrth = V.subtract(
                    gvRaw,
                    V.scale(gu, V.dot(gvRaw, gu)),
                  );
                  const gvLen2 = V.length(gvOrth);
                  if (gvLen2 <= 1e-6) return Infinity;
                  const gv = V.scale(gvOrth, 1 / gvLen2);
                  const gDir = V.add(
                    V.scale(gu, Math.cos(rad)),
                    V.scale(gv, Math.sin(rad)),
                  );
                  const gRot = Rotation.aimPlane(up, tangent, gNrm, gDir, 0);
                  const gPose = parent({
                    position: g.pt.position,
                    rotation: gRot,
                  });
                  const gBend = V.add(
                    g.origin,
                    Q.rotateVector(g.owner.root.rotation, {
                      x: g.elbowDir.x + latShift,
                      y: -g.span,
                      z: -g.span,
                    }),
                  );
                  if (!fit(g.owner.root, g.basePose, g.baseBones, {
                    point: gPose.position, rotation: gPose.rotation, contact: contactLocal,
                    bend: gBend, reach: "exact",
                  }, follower.action).success) return Infinity;
                }
                const b = solved.value.bones;
                for (const { bone, index } of helperSlots) {
                  const j = b[index];
                  if (j) helperFrames.set(bone, placeHelper(Rigid.bone(j)));
                }
                const cross = pairCheck
                  ? (pairCheck(leadFrames, helperFrames)?.depth ?? Infinity)
                  : 0;
                let midline = 0;
                for (const { index, bounds } of handSolids) {
                  const j = b[index];
                  if (!j) continue;
                  const box = bounds(toLeadFrame(placeHelper(Rigid.bone(j))));
                  const nearest = sideSign > 0 ? box.min.x : -box.max.x;
                  if (nearest < Film.FILM_SELF)
                    midline = Math.max(midline, Film.FILM_SELF - nearest);
                }
                return Math.max(cross, midline);
              };
              // A shoulder-centred elbow lies no farther laterally than
              // one upper-arm length. Sweep the palm's tangent half-turn.
              const increment = 2 *
                Math.acos(1 - Math.min(1, Film.FILM_SITE / span));
              const count = Math.ceil(Math.PI / increment);
              for (let i = 0; i <= count && bestPenalty > 0; ++i) {
                const rad = Math.PI * i / count;
                const neutral = evaluatePose(rad, 0);
                if (neutral < bestPenalty) {
                  bestPenalty = neutral;
                  backAngle = rad;
                  backBendLat = 0;
                  if (neutral <= 0) break;
                }
                for (const dirSign of [-1, 1] as const) {
                  if (bestPenalty <= 0) break;
                  let a = 0, b = dirSign * span - elbowDir.x;
                  const phi = (Math.sqrt(5) - 1) / 2;
                  let c = b - phi * (b - a), d = a + phi * (b - a);
                  let fc = evaluatePose(rad, c), fd = evaluatePose(rad, d);
                  while (Math.abs(b - a) > Film.FILM_REFINEMENT) {
                    if (fc < bestPenalty) {
                      bestPenalty =
                      fc;
                      backAngle =
                      rad;
                      backBendLat =
                      c; }
                    if (fd < bestPenalty) {
                      bestPenalty =
                      fd;
                      backAngle =
                      rad;
                      backBendLat =
                      d; }
                    if (bestPenalty <= 0) break;
                    if (fc <= fd) {
                      b =
                      d;
                      d =
                      c;
                      fd =
                      fc;
                      c =
                      b - phi * (b -
                      a);
                      fc =
                      evaluatePose(rad, c); } else {
                      a =
                      c;
                      c =
                      d;
                      fc =
                      fd;
                      d =
                      a + phi * (b -
                      a);
                      fd =
                      evaluatePose(rad, d); }
                  }
                }
              }
            }
          }
        }
      }
      function backTarget(instant: Reader.IInstant, owner: Reader.ISubject) {
        const lead = base(performer, instant);
        const frame = onWrist ? read(instant)?.wrist : pad;
        const source = owner.bones?.[Index[armUpper]];
        const elbow = owner.bones?.[Index[armLower]];
        if (!lead || !frame || !source || !elbow) return undefined;
        const origin = Rigid.preparePoint(owner.root)(source.worldPosition);
        const span = V.distance(source.worldPosition, elbow.worldPosition);
        const point = Rigid.prepareCompose(lead.root)(frame);
        const normal = V.scale(
          Q.rotateVector(
            grip ? owner.root.rotation : point.rotation,
            grip ? front : up,
          ),
          -1,
        );
        const pole = V.subtract(point.position, origin);
        if (!grip && backAngle > 0) {
          const proj = (v: typeof up) => V.subtract(
            v,
            V.scale(normal, V.dot(v, normal)),
          );
          const uRaw = proj(pole);
          const vRaw = proj(Q.rotateVector(owner.root.rotation, up));
          const uLen = V.length(uRaw), vLen = V.length(vRaw);
          if (uLen > 1e-6 && vLen > 1e-6) {
            const uAxis = V.scale(uRaw, 1 / uLen);
            const vOrth = V.subtract(vRaw, V.scale(uAxis, V.dot(vRaw, uAxis)));
            const vOrthLen = V.length(vOrth);
            if (vOrthLen > 1e-6) {
              const vAxis = V.scale(vOrth, 1 / vOrthLen);
              const dir = V.add(
                V.scale(uAxis, Math.cos(backAngle)),
                V.scale(vAxis, Math.sin(backAngle)),
              );
              pole.x = dir.x;
              pole.y = dir.y;
              pole.z = dir.z;
            }
          }
        }
        if (!V.length(V.cross(normal, pole))) return undefined;
        const rotation = Rotation.aimPlane(up, tangent, normal, pole, 0);
        const pose = parent({ position: point.position, rotation });
        const elbowDir = V.subtract(elbow.worldPosition, source.worldPosition);
        const bend = V.add(
          origin,
          Q.rotateVector(owner.root.rotation, {
            x: elbowDir.x + (grip ? 0 : backBendLat),
            y: -span,
            z: grip ? span : -span,
          }),
        );
        const fitted = clearedThumb && thumbBones && helperResolve && helperSkel ? (() => {
          const cur = owner.motion?.pose ?? { skeleton: helperSkel.id, root: null, joints: [] };
          const next = { ...cur, joints: [...cur.joints.filter((j) => !thumbBones.has(j.bone)), ...clearedThumb] };
          return { pose: next, bones: helperResolve(next) };
        })() : undefined;
        return {
          point: pose.position,
          rotation: pose.rotation,
          contact: contactLocal,
          bend,
          reach: "exact" as const,
          ...(fitted ? { fitted } : {}),
        };
      }
      // For the back-palm arm, solve a within-ROM intermediate joint pose
      // against the measured partner and self solids so the arm sweeps behind
      // the partner's torso without penetrating hips or crossing the midline.
      function solveStagePose(
        entryInstant: Reader.IInstant,
        contactInstant: Reader.IInstant,
      ): readonly IAutoMovieJointPose[] | undefined {
        if (grip || !helperResolve || !helperSkel) return undefined;
        const leadGeo = leadRig.geometry ?? leadRig.segments ?? leadRig.profile;
        const helperGeo = helperRig.geometry ??
          helperRig.segments ??
          helperRig.profile;
        const fit = prepareLimbFit(helperRig, `${arm}Arm`);
        const entryOwner = base(partner, entryInstant);
        const contactOwner = base(partner, contactInstant);
        const leadAt = base(performer, contactInstant);
        if (
          !leadGeo ||
          !helperGeo ||
          !fit ||
          !entryOwner?.bones ||
          !contactOwner?.bones ||
          !leadAt?.bones
        )
          return undefined;
        const goal = backTarget(contactInstant, contactOwner);
        if (!goal) return undefined;
        const skelId = helperSkel.id;
        const contactBase = contactOwner.motion?.pose ??
          { skeleton: skelId, root: null, joints: [] };
        const solved = fit(
          contactOwner.root,
          goal.fitted?.pose ?? contactBase,
          goal.fitted?.bones ?? contactOwner.bones,
          goal,
          follower.action,
        );
        if (!solved.success) return undefined;
        const entryPose: IAutoMoviePose = entryOwner.motion?.pose ??
          { skeleton: skelId, root: null, joints: [] };
        const targetPose = solved.value.pose;
        const pairCheck = preparePairs(leadGeo, helperGeo);
        const selfCheck = preparePairs(helperGeo, null);
        const leadFrames = new Map<string, Frame>();
        const placeLead = Rigid.prepareCompose(leadAt.root);
        for (const seg of leadGeo.segments) {
          if (!seg.shapes.length) continue;
          const b = leadAt.bones[Index[seg.bone as Bone]];
          if (b) leadFrames.set(seg.bone, placeLead(Rigid.bone(b)));
        }
        const helperSlots = helperGeo.segments.filter((s) => s.shapes.length)
          .map(({ bone }) => ({ bone, index: Index[bone as Bone] }));
        const helperArmSlots = helperSlots.filter(({ bone }) =>
          bone.startsWith(arm),
        );
        const helperFrames = new Map<string, Frame>();
        const placeHelper = Rigid.prepareCompose(contactOwner.root);
        for (const { bone, index } of helperSlots) {
          const b = contactOwner.bones[index];
          if (b) helperFrames.set(bone, placeHelper(Rigid.bone(b)));
        }
        const toLead = Rigid.prepareLocalPoint(leadAt.root);
        const upperBone = contactOwner.bones[Index[armUpper]];
        if (!upperBone) return undefined;
        const shWorld = Rigid.preparePoint(contactOwner.root)(
          upperBone.worldPosition,
        );
        const sideSign = toLead(shWorld).x >= 0 ? 1 : -1;
        const handSolids = helperGeo.segments
          .filter((s) => s.bone.startsWith(arm) && /Hand|Thumb|Index|Middle|Ring|Little|LowerArm/.test(s.bone))
          .flatMap((s) => s.shapes.map((shape) => ({
            index: Index[s.bone as Bone],
            bounds: Physics.preparePhysicalShapeBounds(shape),
          })));
        const toLeadFrame = Rigid.prepareRelative(leadAt.root);
        const limit = Film.FILM_SELF - Film.FILM_REFINEMENT;
        const evalBones = (bones: NonNullable<Reader.ISubject["bones"]>) => {
          for (const { bone, index } of helperArmSlots) {
            const b = bones[index];
            if (b) helperFrames.set(bone, placeHelper(Rigid.bone(b)));
          }
          const cross = pairCheck(leadFrames, helperFrames)?.depth ?? 0;
          const self = selfCheck(helperFrames, helperFrames)?.depth ?? 0;
          // Keep every distal arm and digit solid on the helper's own side of
          // the partner's sagittal midline so opposing helpers never collide.
          let midline = 0;
          for (const { index, bounds } of handSolids) {
            const b = bones[index];
            if (!b) continue;
            const box = bounds(toLeadFrame(placeHelper(Rigid.bone(b))));
            const nearest = sideSign > 0 ? box.min.x : -box.max.x;
            if (nearest < Film.FILM_SELF)
              midline = Math.max(midline, Film.FILM_SELF - nearest);
          }
          return Math.max(cross, self) + midline;
        };
        // Check if direct path already clears.
        const direct = prepareArmPath(
          arm,
          helperRig,
          0,
          1,
          entryPose,
          targetPose,
          undefined,
          false,
          false,
          false,
          thumbBones,
        );
        let directWorst = 0;
        for (let k = 1; k < 8; ++k)
          directWorst =
            Math.max(directWorst, evalBones(direct(k / 8, entryPose, contactOwner.root).bones));
        if (directWorst <= limit) return undefined;

        const upperRec = helperSkel.bones.find((b) => b.bone === armUpper);
        const lowerRec = helperSkel.bones.find((b) => b.bone === armLower);
        const upperRom = upperRec?.constraint ?? Range[armUpper];
        const lowerRom = lowerRec?.constraint ?? Range[armLower];
        if (!upperRom?.flexion || !upperRom.abduction || !lowerRom?.flexion)
          return undefined;
        const scanUpper = Rom.prepareScanJointRom(armUpper, upperRom);
        const scanLower = Rom.prepareScanJointRom(armLower, lowerRom);
        const okRom = (
          scan: ReturnType<typeof Rom.prepareScanJointRom>,
          j: IAutoMovieJointPose,
        ) => {
          let ok = true;
          scan(j, (_a, _v, excess) => {
            if (excess > Rom.ROM_TOLERANCE) ok = false;
          });
          return ok;
        };
        const tUp = targetPose.joints.find((j) => j.bone === armUpper);
        const tLo = targetPose.joints.find((j) => j.bone === armLower);
        const tHa = targetPose.joints.find((j) => j.bone === armHand);
        const fMin = upperRom.flexion.min;
        const aMax = upperRom.abduction.max;
        const eMax = lowerRom.flexion.max;
        const twMin = upperRom.twist?.min ?? 0;
        const twMax = upperRom.twist?.max ?? 0;
        const baseJoints = contactBase.joints.filter((j) =>
          j.bone !== armUpper && j.bone !== armLower && j.bone !== armHand && !thumbBones?.has(j.bone));
        const flexVals = jointCandidates(
          fMin,
          upperRom.flexion.max,
          tUp?.flexion ?? 0,
        );
        const abdVals = jointCandidates(
          upperRom.abduction.min,
          aMax,
          tUp?.abduction ?? 0,
        );
        const twistVals = jointCandidates(twMin, twMax, tUp?.twist ?? 0);
        const elbowVals = jointCandidates(
          lowerRom.flexion.min,
          eMax,
          tLo?.flexion ?? 0,
        );
        const candidates: { score: number; dist: number; joints: IAutoMovieJointPose[] }[] = [];
        for (const fl of flexVals) {
          for (const ab of abdVals) {
            for (const tw of twistVals) {
              const uJ: IAutoMovieJointPose = {
                bone: armUpper,
                flexion: fl,
                abduction: ab,
                twist: tw,
              };
              if (!okRom(scanUpper, uJ)) continue;
              for (const el of elbowVals) {
                const lJ: IAutoMovieJointPose = {
                  bone: armLower,
                  flexion: el,
                  abduction: 0,
                  twist: (tLo?.twist ?? 0) * (el / Math.max(1, tLo?.flexion ?? 1)),
                };
                if (!okRom(scanLower, lJ)) continue;
                const hJ: IAutoMovieJointPose = {
                  bone: armHand,
                  flexion: (tHa?.flexion ?? 0) * 0.5,
                  abduction: (tHa?.abduction ?? 0) * 0.5,
                  twist: 0,
                };
                const armJoints: IAutoMovieJointPose[] = [
                  uJ,
                  lJ,
                  hJ,
                  ...(clearedThumb ?? []),
                ];
                const pose: IAutoMoviePose = {
                  skeleton: skelId,
                  root: null,
                  joints: [...baseJoints, ...armJoints],
                };
                const s = evalBones(helperResolve(pose));
                if (s < directWorst) {
                  const dist = Math.hypot(
                    fl - (tUp?.flexion ?? 0),
                    ab - (tUp?.abduction ?? 0),
                    tw - (tUp?.twist ?? 0),
                    el - (tLo?.flexion ?? 0),
                  );
                  candidates.push({ score: s, dist, joints: armJoints });
                }
              }
            }
          }
        }
        candidates.sort((a, b) => (a.score <= limit && b.score <= limit
          ? a.dist - b.dist
          : a.score - b.score));
        let bestJoints: readonly IAutoMovieJointPose[] | undefined;
        let bestPathScore = directWorst;
        for (const cand of candidates) {
          const midPose: IAutoMoviePose = {
            skeleton: skelId,
            root: null,
            joints: [...baseJoints, ...cand.joints],
          };
          const p1 = prepareArmPath(
            arm,
            helperRig,
            0,
            1,
            entryPose,
            midPose,
            undefined,
            false,
            false,
            false,
            thumbBones,
          );
          const p2 = prepareArmPath(
            arm,
            helperRig,
            0,
            1,
            midPose,
            targetPose,
            undefined,
            false,
            false,
            false,
            thumbBones,
          );
          let worst = cand.score;
          for (let k = 1; k < 8 && worst < bestPathScore; ++k) {
            worst = Math.max(
              worst,
              evalBones(p1(k / 8, entryPose, contactOwner.root).bones),
              evalBones(p2(k / 8, entryPose, contactOwner.root).bones),
            );
          }
          if (worst < bestPathScore) {
            bestPathScore = worst;
            bestJoints = cand.joints;
            if (worst <= limit) break;
          }
        }
        return bestJoints;
      }
      const inStage = solveStagePose(
        { filmSecond: follower.entry },
        { filmSecond: from },
      );
      const outStage = solveStagePose(
        { filmSecond: follower.interval.end, side: "left" },
        { filmSecond: until, side: "left" },
      );
      const midIn = inStage
        ? follower.entry + (from - follower.entry) * 0.5
        : from;
      const midOut = outStage
        ? until + (follower.interval.end - until) * 0.5
        : until;
      const stages = inStage || outStage
        ? [
            ...(inStage ? [{ start: midIn, end: midIn }] : []),
            { start: from, end: until },
            ...(outStage ? [{ start: midOut, end: midOut }] : []),
          ]
        : undefined;
      arms.push({
        performer: partner,
        action: follower.action,
        limb: `${arm}Arm`,
        start: follower.entry,
        end: follower.interval.end,
        freeArm: {
          arrival: midIn,
          release: midOut,
          ...(stages ? { stages } : {}),
          digits: thumbBones,
          base: (instant) => base(partner, instant),
        },
        at(instant, owner) {
          const stageJoints = instant.filmSecond < from
            ? inStage
            : instant.filmSecond > until
              ? outStage
              : undefined;
          if (stageJoints && helperResolve && helperSkel) {
            const cur = owner.motion?.pose ?? { skeleton: helperSkel.id, root: null, joints: [] };
            const override = new Set(stageJoints.map((j) => j.bone));
            const placed = {
              ...cur,
              joints: [
                ...cur.joints.filter((j) => !override.has(j.bone)),
                ...stageJoints,
              ],
            };
            const bones = helperResolve(placed);
            const tip = bones[Index[armHand]];
            const el = bones[Index[armLower]];
            if (tip && el) {
              const world = Rigid.preparePoint(owner.root);
              return {
                success: true,
                value: {
                  point: world(tip.worldPosition),
                  rotation: Q.multiply(owner.root.rotation, tip.worldRotation),
                  bend: world(el.worldPosition),
                  reach: "exact",
                  fitted: { pose: placed, bones },
                },
              };
            }
          }
          const target = backTarget(instant, owner);
          if (!target)
            return failure("reference", "Missing a supported wrist or torso.");
          return { success: true, value: target };
        },
      });
      contacts.push({
        performer: partner,
        action: follower.action,
        start: from,
        end: until,
        part: `${arm}Hand`,
        kind,
        counterpart: performer,
        ...(!grip && { region: arm === "left" ? "palmLeft" : "palmRight" }),
        support: {
          kind: "person",
          subject: performer,
          type: "bone",
          bone: targetSpec.bone,
        },
      });
    }
    consumed.add(part).add(link);
  }
  return { success: true, value: { arms, contacts, consumed } };
}
type Link = Extract<IHumanAction.Part, { type: "meetingLink" }>;

type Drape = NonNullable<ReturnType<typeof prepareDrape>>;

/** Bisect the measured intervals between rest, contact and the two stops. */
function jointCandidates(min: number, max: number, target: number): number[] {
  const knots = [...new Set([min, max, 0, target].filter((x) => x >= min && x <= max))].sort(
    (a, b) => a - b,
  );
  return knots.flatMap((angle, index) =>
    index === 0 ? [angle] : [(knots[index - 1]! + angle) / 2, angle],
  );
}

function prepareHold(
  base: IGoalContext["base"], performer: string, partner: string, drape: Drape, shoulder: Frame,
  start: number, end: number, rest: NonNullable<ReturnType<Drape>>,
) {
  let time: number | undefined;
  let side: Reader.IInstant["side"];
  let held: ReturnType<Drape>;
  let endRest: ReturnType<Drape> | undefined;
  let endComputed = false;
  return (instant: Reader.IInstant) => {
    if (instant.filmSecond <= start) return rest;
    if (instant.filmSecond >= end) {
      if (!endComputed) {
        endComputed = true;
        const actor = base(performer, { filmSecond: end, side: "left" });
        const helper = base(partner, { filmSecond: end, side: "left" });
        endRest = actor && helper
          ? drape(Rigid.prepareRelative(actor.root)(Rigid.prepareCompose(helper.root)(shoulder)))
          : rest;
      }
      return endRest;
    }
    if (instant.filmSecond === time && side === instant.side) return held;
    const actor = base(performer, instant);
    const helper = base(partner, instant);
    if (!actor || !helper) return;
    held =
      drape(Rigid.prepareRelative(actor.root)(Rigid.prepareCompose(helper.root)(shoulder)));
    time = instant.filmSecond;
    side = instant.side;
    return held;
  };
}
