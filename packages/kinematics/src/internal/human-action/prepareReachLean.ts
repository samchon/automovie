import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Rom } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMovieMotionGoal,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { handSite } from "../human-goals/handSite";
import type { IRetainedProps } from "../performance/retainedProps";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import type { ITrunkBalanceState } from "./ITrunkBalanceState";
import { armReachRadius } from "./armReachRadius";
import { legSegmentLengths } from "./legSegmentLengths";
import { lumbopelvicRhythm } from "./lumbopelvicRhythm";
import { prepareTrunkShoulder } from "./prepareTrunkShoulder";
import { trunkBalance } from "./trunkBalance";
import { worksArm } from "./worksArm";

/** Recruit the hip or seated spine hinge only when the stationary wrist lies beyond full extension. */
export function prepareReachLean(
  action: IHumanAction,
  rig: IRig,
  placement: Frame,
  entered: readonly IAutoMovieJointPose[],
  fixed?: (id: string, site?: string) => Frame | undefined,
  frozen?: (
    id: string,
    site: string | undefined,
    until: number,
  ) => Frame | undefined,
  props?: IRetainedProps,
): (Extract<IHumanAction.Part, { type: "trunkLean" }> & { props: { twistDeg?: number; bendDeg?: number; hang?: "left" | "right" } }) | undefined {
  const arm = action.parts.find((part) => part.type === "reachArm");
  const drive = !arm
    ? action.parts.find((part) => part.type === "gripDrive")
    : undefined;
  const grip = !arm && !drive
    ? action.parts.find((part) => part.type === "gripOn")
    : undefined;
  const score = !arm && !drive && !grip
    ? action.parts.find((part) => part.type === "voice" || part.type === "typing" ||
        part.type === "pressSites") : undefined;
  const seated = action.row.entryBase === "seated";
  if ((!arm && !drive && !grip && !score) || !rig.resolve || !rig.skeleton ||
      (action.row.entryBase !== "standing" && !seated) ||
      action.row.overlay !== null ||
      action.parts.some((part) => part !== arm && part !== drive && part !== grip && part !== score &&
        part.type !== "entered" && part.type !== "enteredStanding" && part.type !== "standingEntry" &&
        part.type !== "handClose" && part.type !== "cue" && part.type !== "drive" &&
        part.type !== "custodyCarry" &&
        !(part.type === "stand" && !part.props.sway && !part.props.on && !part.props.side))) return;
  if (score) {
    if (score.type === "pressSites" && score.props.arms === "kept") return;
    const bones = rig.resolve({
      skeleton: rig.skeleton.id,
      root: null,
      joints: [...entered],
    });
    const hip = bones[Index.leftUpperLeg]?.worldPosition;
    const spineBone = bones[Index.spine]?.worldPosition;
    const pivotJoint = seated ? (spineBone ?? hip) : hip;
    if (!pivotJoint) return;
    const pivot = { x: 0, y: pivotJoint.y, z: pivotJoint.z };
    const times = new Map(
      action.row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
    );
    const start = score.props.start ?? "start";
    const end = (score.type === "typing" ? undefined : score.props.end) ??
      "end";
    const tStart = times.get(start), tEnd = times.get(end);
    if (tStart === undefined || tEnd === undefined || !(tStart < tEnd)) return;
    if (!action.score?.contacts.length) return;
    const { contacts: targets, prop } = action.score;
    // Keep the hinge stationary throughout every resolved finger contact.
    // The score clock is relative to the action entry.
    let first = Infinity;
    let last = -Infinity;
    for (const contact of targets) {
      first = Math.min(first, contact.touch);
      last = Math.max(last, contact.rest);
    }
    let stageStart: string | undefined;
    let stageEnd: string | undefined;
    let riseEnd = tStart;
    let fallStart = tEnd;
    for (const [name, time] of times) {
      if (time > riseEnd && time <= action.row.entry + first) {
        stageStart = name;
        riseEnd = time;
      }
      if (time < fallStart && time >= action.row.entry + last) {
        stageEnd = name;
        fallStart = time;
      }
    }
    if (!stageStart || !stageEnd) return;
    const toLocal = Rigid.prepareRelative(placement);
    let maxTurn = 0;
    for (const item of targets) {
      const world = fixed?.(prop, item.site) ??
        frozen?.(prop, item.site, action.row.entry);
      if (!world) continue;
      const shoulder = bones[Index[`${item.side}UpperArm`]]?.worldPosition;
      const elbow = bones[Index[`${item.side}LowerArm`]]?.worldPosition;
      const hand = bones[Index[`${item.side}Hand`]]?.worldPosition;
      if (!shoulder || !elbow || !hand) continue;
      const digitPos = rigSite(
        rig,
        bones,
        handSite(item.side, item.digit),
      )?.position;
      if (!digitPos) return;
      const tipLen = V.distance(hand, digitPos);
      const a = V.distance(shoulder, elbow), b = V.distance(elbow, hand);
      // Morrey et al. 1981 (30 deg functional elbow margin, matching reachArm)
      // plus the finger offset, measured to the depressed key surface.
      const radius = armReachRadius(a, b, { type: "bend", least: 30 }) + tipLen;
      const depressed =
        item.travel > 0
          ? {
              ...world,
              position: V.addScaled(
                world.position,
                Q.rotateVector(world.rotation, { x: 0, y: 1, z: 0 }),
                -item.travel,
              ),
            }
          : world;
      const localKey = toLocal(depressed).position;
      if (V.distance(shoulder, localKey) <= radius) continue;
      const p = V.subtract(shoulder, pivot);
      const h = V.subtract(localKey, pivot);
      if (!(V.length(h) > 0)) return;
      const distance = (V.dot(p, p) + V.dot(h, h) -
        radius * radius) /
        (2 *
        V.length(h));
      const turns = Rotation.solveCirclePlane(
        V.normalize(h),
        p,
        { x: 1, y: 0, z: 0 },
        distance,
      );
      const turn = Math.min(...turns.filter((radians) => radians > 0));
      if (Number.isFinite(turn) && turn > maxTurn) maxTurn = turn;
    }
    if (!(maxTurn > 0)) return;
    const maxOf = (bone: Bone) =>
      (rig.skeleton!.bones.find((item) => item.bone === bone)?.constraint ??
        Rom[bone])?.flexion?.max ??
        0;
    const limitDeg = seated
      ? maxOf("spine") + maxOf("chest")
      : Math.min(maxOf("leftUpperLeg"), maxOf("rightUpperLeg"));
    const angle = maxTurn / Q.DEG2RAD;
    if (!(angle > 0 && angle <= limitDeg)) return;
    return {
      type: "trunkLean",
      props: {
        start,
        end,
        toward: { type: "heading", azimuth: 0 },
        share: seated ? "spine" : "hips",
        angle,
        rise: { start, end: stageStart },
        fall: { start: stageEnd, end },
      },
    };
  }
  let margin: IAutoMovieMotionGoal.IMargin | undefined;
  let side: "left" | "right";
  let start: string;
  let back: string;
  let upright: string | undefined;
  let stageStart: string;
  let stageEnd: string;
  let align: "frame" | "contact" = "frame";
  let circleRadius: number | undefined;
  let surface: Parameters<typeof handSite>[1];
  let target: Target;
  let fromTarget: Target | undefined;
  let fromAlign: "frame" | "contact" = "frame";
  let allowOwnLink = false;
  let heldProp: { prop: string; site?: string } | undefined;
  let meetingWidth = 0;
  if (grip) {
    const { side: gripSide, take, stages, target: gripTarget, recourse, time, start: gripStart = "start" } = grip.props;
    if (!take || stages?.length !== 2 || gripTarget.type !== "site" || !gripTarget.entity ||
        gripTarget.along || (recourse &&
          recourse.length > 0 &&
          !recourse.includes("lean"))) return;
    const lifted = stages[0]?.start;
    const carryEnd = stages[1]?.start;
    if (!lifted || !carryEnd || time === gripStart || lifted === carryEnd)
      return;
    side = gripSide;
    start = gripStart;
    back = carryEnd;
    stageStart = time;
    stageEnd = lifted;
    surface = "grip";
    target = gripTarget;
  } else if (drive) {
    const { effector, target: driveTarget, time, holdEnd = "end", release = holdEnd, start: driveStart = "start", end } = drive.props;
    if (driveTarget.type !== "site" || !driveTarget.entity || driveTarget.along || !end ||
        effector.surface !== "grip" || time === driveStart || release === end) return;
    side = effector.side;
    start = driveStart;
    back = end;
    stageStart = time;
    stageEnd = release;
    surface = "grip";
    target = driveTarget;
  } else {
    const { recourse, side: armSide, stages, start: armStart = "start", back: armBack, upright: armUpright } = arm!.props;
    if (stages.length !== 1 || !armBack) return;
    const stage = stages[0];
    if (!stage || (stage.type !== "goal" && stage.type !== "trace" &&
        !(stage.type === "stroke" &&
          stage.stroke.type === "between")) || !stage.end ||
        stage.start === armStart || stage.end === armBack) return;
    const goal = stage.type === "goal"
      ? stage.goal
      : stage.type === "stroke" && stage.stroke.type === "between"
        ? stage.stroke.to
        : undefined;
    const effector = goal
      ? goal.effector
      : stage.type === "trace"
        ? stage.effector
        : undefined;
    align =
      goal ? (goal.align ?? "frame") : stage.type === "trace" ? (stage.align ?? "frame") : "frame";
    if (goal && goal.offset) return;
    margin = goal?.margin;
    if (stage.type === "trace" && (stage.path.type !== "circle" || typeof stage.path.radius !== "number" ||
        !(stage.path.radius > 0 && Number.isFinite(stage.path.radius)))) return;
    const rawTarget = stage.type === "trace" ? stage.frame : goal!.target;
    const meetingAt = rawTarget.type === "meeting" && "at" in rawTarget.meeting
      ? rawTarget.meeting.at
      : undefined;
    // Composite partner meetings (e.g. toast) omit explicit recourse; honor explicit refusals (e.g. recourse: []).
    const allowedLean = recourse !== undefined
      ? recourse.includes("lean")
      : meetingAt !== undefined;
    if (!allowedLean) return;
    if (effector?.type === "held") {
      if (!meetingAt) return;
      heldProp = { prop: effector.prop, site: effector.site };
      surface = "grip";
    } else if (effector?.type === "hand" && effector.side === armSide) {
      surface = effector.surface;
    } else return;
    side = armSide;
    start = armStart;
    back = armBack;
    upright = armUpright;
    stageStart = stage.start;
    stageEnd = stage.end;
    if (meetingAt && rawTarget.type === "meeting") {
      target = meetingAt;
      meetingWidth = "width" in rawTarget.meeting && typeof rawTarget.meeting.width === "number"
        ? rawTarget.meeting.width : 0;
    } else {
      target = rawTarget;
    }
    allowOwnLink = goal?.track === "frozen";
    if (
      stage.type === "trace" &&
      stage.path.type === "circle" &&
      typeof stage.path.radius === "number"
    )
      circleRadius = stage.path.radius;
    if (stage.type === "stroke" && stage.stroke.type === "between") {
      fromTarget = stage.stroke.from.target;
      fromAlign = stage.stroke.from.align ?? "frame";
    }
  }
  const site = rig.sites.get(handSite(side, surface));
  if (!site || site.bone !== `${side}Hand` || surface === "wrist") return;
  const bones = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: [...entered],
  });
  const ownLink = allowOwnLink
    ? (link: string): Frame | undefined => {
        const rec = rig.skeleton?.bones.find((b) => b.bone === link);
        const bone = rec ? bones[Index[rec.bone]] : undefined;
        return bone
          ? Rigid.prepareCompose(placement)(Rigid.bone(bone))
          : undefined;
      }
    : undefined;
  const world = resolveFixed(
    target,
    (drive || grip) && frozen
      ? (id, site) => fixed?.(id, site) ?? frozen(id, site, action.row.entry)
      : fixed,
    ownLink,
    action.row.performer,
  );
  if (!world) return;
  const contact = align === "contact"
    ? {
        position: world.position,
        rotation: Q.multiply(world.rotation, { x: 0, y: 0, z: 1, w: 0 }),
      }
    : world;
  const localTarget = Rigid.prepareRelative(placement)(contact);
  const hip = bones[Index.leftUpperLeg]?.worldPosition;
  const spineBone = bones[Index.spine]?.worldPosition;
  const pivotJoint = seated ? (spineBone ?? hip) : hip;
  const shoulder = bones[Index[`${side}UpperArm`]]?.worldPosition;
  const elbow = bones[Index[`${side}LowerArm`]]?.worldPosition;
  const tip = bones[Index[`${side}Hand`]]?.worldPosition;
  if (!pivotJoint || !shoulder || !elbow || !tip) return;
  let wrist: Vector;
  let rotation: Frame["rotation"] | undefined;
  if (heldProp) {
    // Estimate the held wrist position along the shoulder-to-meeting line,
    // subtracting half the meeting width and the prop's handle-to-rim radial reach.
    const propSites = props?.sites.get(heldProp.prop);
    const rim = heldProp.site ? propSites?.get(heldProp.site) : undefined;
    const handleId = props?.participants?.get(heldProp.prop)?.affordances
      ?.find((a) => a.kind === "handle")?.id;
    const handle = handleId ? propSites?.get(handleId) : undefined;
    const propSpan = rim && handle
      ? Math.hypot(
          rim.position.x - handle.position.x,
          rim.position.z - handle.position.z,
        )
      : 0;
    const toTarget = V.subtract(localTarget.position, shoulder);
    const toLen = V.length(toTarget);
    const pullback = 0.5 * meetingWidth +
      propSpan +
      V.length(site.frame.position);
    const dy = rim && handle ? rim.position.y - handle.position.y : 0;
    const baseTarget = {
      x: localTarget.position.x,
      y: localTarget.position.y - dy,
      z: localTarget.position.z,
    };
    wrist =
      toLen > 1e-6 ? V.addScaled(baseTarget, toTarget, -Math.min(pullback, toLen) / toLen) : baseTarget;
  } else {
    const localWrist = grip
      ? localTarget
      : Rigid.prepareParent(site.frame)(localTarget);
    wrist = localWrist.position;
    if (!grip && circleRadius === undefined) rotation = localWrist.rotation;
  }
  if (
    !seated &&
    hip &&
    localTarget.position.y < hip.y &&
    (grip ||
    arm?.props.recourse?.includes("lower"))
  )
    return;
  const a = V.distance(shoulder, elbow), b = V.distance(elbow, tip);
  // Morrey et al. 1981, J Bone Joint Surg Am 63:872. The near-extension
  // limit of the functional arc is 30 degrees (reach.margin).
  const limitRadius = armReachRadius(a, b, margin);
  const radius = margin
    ? limitRadius
    : armReachRadius(a, b, { type: "bend", least: 30 });
  // Expand |rot(X, pitch) shoulder - wrist|² = radius² about the
  // same hip or spine line as prepareTrunkPivot. IK-Geo a3a1675, subproblem 4.
  const pivot = { x: 0, y: pivotJoint.y, z: pivotJoint.z };
  const p = V.subtract(shoulder, pivot);
  const legHeight = legSegmentLengths(bones, "left")?.total ?? 0;
  const fromWorld = fromTarget
    ? resolveFixed(fromTarget, fixed, ownLink, action.row.performer)
    : undefined;
  const fromFrame = fromWorld ? (() => {
    const fc = fromAlign === "contact"
      ? { position: fromWorld.position, rotation: Q.multiply(fromWorld.rotation, { x: 0, y: 0, z: 1, w: 0 }) } : fromWorld;
    return Rigid.prepareRelative(placement)(Rigid.prepareParent(site.frame)(fc));
  })() : undefined;
  const fromWrist = fromFrame?.position;
  const elbowMaxFlex = (rig.skeleton.bones.find((item) => item.bone === `${side}LowerArm`)?.constraint
    ?? Rom[`${side}LowerArm`])?.flexion?.max ?? 145;
  const minArmDist = fromWrist
    ? Math.sqrt(Math.max(0, a * a + b * b + 2 * a * b * Math.cos(elbowMaxFlex * Q.DEG2RAD))) + Film.FILM_SITE
    : 0;
  let turn: number;
  let shift: number | undefined;
  let twistDeg: number | undefined;
  let bendDeg: number | undefined;
  let share: "hips" | "spine" | "rhythm" = seated ? "spine" : "hips";
  if (circleRadius === undefined) {
    if (V.distance(shoulder, wrist) <= limitRadius) return;
    const h = V.subtract(wrist, pivot);
    const distance = (V.dot(p, p) + V.dot(h, h) -
      radius * radius) /
      (2 *
      V.length(h));
    const turns = Rotation.solveCirclePlane(
      V.normalize(h),
      p,
      { x: 1, y: 0, z: 0 },
      distance,
    );
    turn = Math.min(...turns.filter((radians) => radians > 0));
    if (!seated && Number.isFinite(turn) && legHeight > 0) {
      // Counterbalance forward trunk mass using Esola et al. (1996) 64:28:8
      // lumbopelvic rhythm plus posterior pelvis shift over the rig's exact
      // measured foot support polygon and segment mass model (prepareTrunkBalance).
      const limitOf = (bone: Bone) =>
        (rig.skeleton!.bones.find((item) => item.bone === bone)?.constraint ??
          Rom[bone])?.flexion;
      const hipLimit = Math.min(limitOf("leftUpperLeg")?.max ?? NaN, limitOf("rightUpperLeg")?.max ?? NaN) *
        Q.DEG2RAD;
      const spineLimit = ((limitOf("spine")?.max ??
        0) +
        (limitOf("chest")?.max ??
        0)) *
        Q.DEG2RAD;
      const ankleMin = Math.max(limitOf("leftFoot")?.min ?? -30, limitOf("rightFoot")?.min ?? -30) *
        Q.DEG2RAD;
      const maxShift = legHeight *
        Math.sin(Math.min(Math.abs(ankleMin), 40 * Q.DEG2RAD));
      const chestBone = bones[Index.chest]?.worldPosition;
      const links = spineBone && chestBone && hip
        ? [
            V.subtract(spineBone, hip),
            V.subtract(chestBone, spineBone),
            V.subtract(shoulder, chestBone),
          ]
        : undefined;
      const times = new Map(
        action.row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
      );
      const tStart = times.get(start), tStageStart = times.get(stageStart);
      const tStageEnd = times.get(stageEnd), tEnd = times.get(upright ?? back);
      const tRise = tStart !== undefined && tStageStart !== undefined && tStageStart > tStart
        ? tStageStart - tStart
        : 0.5;
      const tFall = tStageEnd !== undefined && tEnd !== undefined && tEnd > tStageEnd
        ? tEnd - tStageEnd
        : 0.5;
      const balance = trunkBalance(rig, entered, bones, tRise, tFall, {
        side,
        wrist,
        rotation,
      });
      const openingBalance = fromFrame && trunkBalance(rig, entered, bones, tRise, tFall,
        { side, wrist: fromFrame.position, rotation: fromFrame.rotation });
      const shoulderAt = (
        angle: number,
        z: number,
        useRhythm: boolean,
      ): Vector => {
        const dy = Math.sqrt(Math.max(0, (legHeight - z) * (legHeight + z))) -
          legHeight;
        if (useRhythm && links) {
          let y = pivot.y + dy, pz = pivot.z + z;
          for (
            const [i, factor] of
            lumbopelvicRhythm.cumulativeShares.entries()
          ) {
            const cos = Math.cos(angle * factor), sin = Math.sin(angle * factor), link = links[i]!;
            y += link.y * cos - link.z * sin;
            pz += link.y * sin + link.z * cos;
          }
          return { x: shoulder!.x, y, z: pz };
        }
        const cos = Math.cos(angle), sin = Math.sin(angle);
        return {
          x: shoulder!.x,
          y: pivot.y + dy + p.y * cos - p.z * sin,
          z: pivot.z + z + p.y * sin + p.z * cos,
        };
      };
      // Without a support polygon there is no balance objective for a
      // horizontal shift. Preserve the exact hinge solution above.
      if (balance && hipLimit > 0 && Number.isFinite(hipLimit) && maxShift > 0) {
        const useRhythm = !!links && spineLimit > 0;
        const candShare: "hips" | "rhythm" = useRhythm ? "rhythm" : "hips";
        const maxTotalAngle = lumbopelvicRhythm.maxTotalFlexion(
          hipLimit,
          spineLimit,
          candShare,
        );
        interface ICandidate {
          state: ITrunkBalanceState;
          excess: number;
          spread: number;
          extended: boolean;
        }
        let best: ICandidate | undefined;
        const branches = new Map<string, ICandidate>();
        const better = (
          candidate: ICandidate,
          prior: ICandidate | undefined,
        ): boolean => {
          if (!prior) return true;
          if (candidate.excess !== prior.excess)
            return candidate.excess <
            prior.excess;
          if (!candidate.excess && candidate.extended !== prior.extended)
            return !candidate.extended;
          return candidate.spread === prior.spread
            ? candidate.state.angleDeg < prior.state.angleDeg
            : candidate.spread < prior.spread;
        };
        const consider = (
          angle: number,
          z: number,
          extended: boolean,
          yaw = 0,
          mode: ITrunkBalanceState["share"] = candShare,
        ) => {
          const state: ITrunkBalanceState = {
            angleDeg: angle / Q.DEG2RAD,
            share: mode,
            shiftZ: z,
            kneeDeg: 0,
            ankleDeg: 0,
            twistDeg: yaw,
          };
          const peak = balance(state);
          if (!Number.isFinite(peak.excess) || !Number.isFinite(peak.spread))
            return;
          // A round trip enters and leaves the first endpoint. Check the
          // opposite endpoint for fit but use the opening arm for the ramps.
          const score = openingBalance ? openingBalance(state) : peak;
          if (!Number.isFinite(score.excess) || !Number.isFinite(score.spread))
            return;
          const candidate: ICandidate = {
            state,
            excess: score.excess,
            spread: score.spread,
            extended,
          };
          const key = `${mode}:${yaw}:${extended ? 1 : 0}`;
          if (better(candidate, branches.get(key)))
            branches.set(key, candidate);
          if (better(candidate, best)) best = candidate;
        };
        const zSteps = 24;
        for (let iz = 0; iz <= zSteps; ++iz) {
          const z = -(maxShift * iz) / zSteps;
          const tilt = Math.asin(
            Math.max(-0.99, Math.min(0.99, z / legHeight)),
          );
          const maxAngle = lumbopelvicRhythm.maxCoupledFlexion(
            hipLimit,
            tilt,
            maxTotalAngle,
            useRhythm,
          );
          if (!(maxAngle > 0)) continue;
          const findMin = (targetRadius: number): number => {
            for (let ia = 1; ia <= 32; ++ia) {
              const ang = (maxAngle * ia) / 32;
              const sh = shoulderAt(ang, z, useRhythm);
              if (V.distance(sh, wrist) <= targetRadius &&
                  (!fromWrist || V.distance(sh, fromWrist) >= minArmDist)) {
                let lo = (maxAngle * (ia - 1)) / 32, hi = ang;
                const step = Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD;
                while (hi - lo > step) {
                  const mid = (lo + hi) / 2;
                  const msh = shoulderAt(mid, z, useRhythm);
                  if (V.distance(msh, wrist) <= targetRadius &&
                      (!fromWrist ||
                        V.distance(msh, fromWrist) >= minArmDist)) hi =
                        mid;
                  else lo = mid;
                }
                return hi;
              }
            }
            return NaN;
          };
          const angFunc = findMin(radius);
          if (Number.isFinite(angFunc)) consider(angFunc, z, false);
          const angFull = margin ? NaN : findMin(limitRadius - Film.FILM_SITE);
          if (Number.isFinite(angFull)) consider(angFull, z, true);
        }
        if ((!best || best.excess > 0) && rotation && arm) {
          const project = prepareTrunkShoulder(rig, entered, side, bones);
          const available = (bone: Bone, bound: "min" | "max"): number => {
            const joint = rig.skeleton!.bones.find(
              (item) => item.bone === bone,
            );
            const range = (joint?.constraint ?? Rom[bone])?.twist;
            return range
              ? range[bound] - (entered.find((item) => item.bone === bone)?.twist ?? 0)
              : 0;
          };
          // The shoulder follows the planted legs' circle for a fixed
          // trunk pose. Intersect it with the arm sphere as above.
          const leg = { x: 0, y: legHeight, z: 0 };
          const bound = limitRadius - Film.FILM_SITE;
          if (project && bound > 0) for (
            const mode of
            [candShare, "spine"] as const
          )
          for (const end of ["min", "max"] as const)
          for (let step = 1; step <= 4; ++step) {
            const yaw = (step /
              4) *
              (available("spine", end) +
              available("chest", end));
            if (!yaw) continue;
            for (let ia = 1; ia <= 32; ++ia) {
              const angle = (mode === "spine" ? spineLimit : maxTotalAngle) * ia /
                32;
              const at = project({
                angleDeg: angle / Q.DEG2RAD,
                share: mode,
                shiftZ: 0,
                kneeDeg: 0,
                ankleDeg: 0,
                twistDeg: yaw,
              });
              if (!at) continue;
              const center = V.subtract(at, leg);
              const delta = V.subtract(wrist, center);
              const length = V.length(delta);
              if (!(length > 0)) continue;
              const plane = (V.dot(leg, leg) + V.dot(delta, delta) -
                bound * bound) /
                (2 *
                length);
              for (
                const tilt of
                Rotation.solveCirclePlane(
                  V.normalize(delta),
                  leg,
                  { x: 1, y: 0, z: 0 },
                  plane,
                )
              ) {
                if (tilt > 0 || tilt < ankleMin || tilt < -Math.PI / 2 ||
                    lumbopelvicRhythm.pelvisPitch(angle, mode) - tilt > hipLimit) continue;
                const z = legHeight * Math.sin(tilt);
                const sh = {
                  x: center.x,
                  y: center.y + legHeight * Math.cos(tilt),
                  z: center.z + z,
                };
                if (fromWrist && V.distance(sh, fromWrist) < minArmDist)
                  continue;
                consider(angle, z, true, yaw, mode);
              }
            }
          }
        }
        // Compare ankle paths for each surviving trunk branch. Their
        // capture points can rank differently during the return.
        let refined: ICandidate | undefined;
        for (const candidate of branches.values()) {
          const score = (openingBalance ?? balance)(candidate.state, true);
          if (!Number.isFinite(score.excess) || !Number.isFinite(score.spread))
            continue;
          const trial: ICandidate = {
            ...candidate,
            excess: score.excess,
            spread: score.spread,
            state: { ...candidate.state, bendDeg: score.bendDeg },
          };
          if (better(trial, refined)) refined = trial;
        }
        if (refined) {
          const state = refined.state;
          twistDeg = state.twistDeg || undefined;
          bendDeg = state.bendDeg;
          turn = state.angleDeg * Q.DEG2RAD;
          shift = state.shiftZ || undefined;
          share = state.share;
        }
      }
    }
  } else {
    const r = circleRadius;
    const localRot = Q.multiply(Q.inverse(placement.rotation), world.rotation);
    const u = Q.rotateVector(localRot, { x: 1, y: 0, z: 0 });
    const v = Q.rotateVector(localRot, { x: 0, y: 0, z: 1 });
    // Exact farthest distance from shoulder S to the circle wrist + r(cos u + sin v).
    function far(s: Vector): number {
      const d = V.subtract(wrist, s);
      const du = V.dot(d, u), dv = V.dot(d, v);
      const parallel = Math.hypot(du, dv);
      const perp2 = Math.max(0, V.dot(d, d) - parallel * parallel);
      return Math.hypot(Math.sqrt(perp2), parallel + r);
    }
    if (far(shoulder) <= limitRadius) return;
    const maximum = (bone: Bone) =>
      (rig.skeleton!.bones.find((item) => item.bone === bone)?.constraint ??
        Rom[bone])?.flexion?.max ??
        NaN;
    const limit = Math.min(maximum("leftUpperLeg"), maximum("rightUpperLeg")) *
      Q.DEG2RAD;
    if (!(limit > 0 && Number.isFinite(limit))) return;
    const targetRadius = radius;
    const pivoted = (radians: number): Vector => {
      const cos = Math.cos(radians), sin = Math.sin(radians);
      return {
        x: shoulder!.x,
        y: pivot.y + p.y * cos - p.z * sin,
        z: pivot.z + p.y * sin + p.z * cos,
      };
    };
    let low = 0, high = NaN;
    const steps = 32;
    for (let i = 1; i <= steps; ++i) {
      const angle = (limit * i) / steps;
      if (far(pivoted(angle)) <= targetRadius) {
        high = angle;
        low = (limit * (i - 1)) / steps;
        break;
      }
    }
    if (!Number.isFinite(high)) return;
    const step = Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD;
    while (high - low > step) {
      const mid = (low + high) / 2;
      if (far(pivoted(mid)) <= targetRadius) high = mid;
      else low = mid;
    }
    turn = high;
  }
  if (!Number.isFinite(turn)) return;
  const end = upright ?? back;
  // The other arm hangs under gravity while the trunk tilts, unless a part
  // of this action works with it.
  const idle = side === "left" ? "right" : "left";
  return {
    type: "trunkLean",
    props: {
      ...(worksArm(action.parts, idle) ? {} : { hang: idle }),
      start,
      end,
      toward: { type: "heading", azimuth: 0 },
      share,
      angle: turn / Q.DEG2RAD,
      ...(shift !== undefined ? { shift } : {}),
      ...(twistDeg !== undefined ? { twistDeg } : {}),
      ...(bendDeg !== undefined ? { bendDeg } : {}),
      rise: { start, end: stageStart },
      fall: { start: stageEnd, end },
    },
  };
}

function resolveFixed(
  target: Target,
  fixed?: (id: string, site?: string) => Frame | undefined,
  ownLink?: (link: string) => Frame | undefined,
  performer?: string,
): Frame | undefined {
  if (target.type === "world") return target.transform;
  if (target.type === "site" && target.entity && !target.along)
    return fixed?.(target.entity, target.site);
  if (target.type === "link" && (!target.entity || target.entity === performer))
    return ownLink?.(target.link);
  if (target.type === "offset") {
    const base = resolveFixed(target.of, fixed, ownLink, performer);
    if (!base) return undefined;
    if (target.axes === "world") return {
      position: V.add(base.position, target.transform.position),
      rotation: target.transform.rotation,
    };
    return Rigid.prepareCompose(base)(target.transform);
  }
  return undefined;
}
