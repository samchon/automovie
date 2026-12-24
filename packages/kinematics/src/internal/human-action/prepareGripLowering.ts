import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Rom } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
} from "@automovie/interface";

import { transverseGrip } from "../human-custody/transverseGrip";
import { handSite } from "../human-goals/handSite";
import type { IRetainedProps } from "../performance/retainedProps";
import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import { armReachRadius } from "./armReachRadius";
import { legSegmentLengths } from "./legSegmentLengths";
import { lumbopelvicRhythm } from "./lumbopelvicRhythm";
import { trunkBalance } from "./trunkBalance";

/** Lower the shoulder on a planted base before a low take or reach, then rise on return. */
export function prepareGripLowering(
  action: IHumanAction, rig: IRig, root: Frame, joints: readonly IAutoMovieJointPose[],
  frozen: (id: string, site: string, time: number) => Frame | undefined,
  props?: IRetainedProps,
): (Extract<IHumanAction.Part, { type: "trunkCrouch" }> & { props: { bendDeg?: number } }) | undefined {
  const grip = action.parts.find((p) => p.type === "gripOn");
  const arm = !grip
    ? action.parts.find((p) => p.type === "reachArm")
    : undefined;
  if ((!grip &&
    !arm) || action.row.entryBase !== "standing" || action.row.overlay !== null ||
      action.parts.some((p) => p !== grip && p !== arm && p.type !== "entered" &&
        p.type !== "enteredStanding" && p.type !== "standingEntry" && p.type !== "handClose" && p.type !== "cue") ||
      !rig.human || !rig.skeleton || !rig.resolve) return;
  const bones = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: [...joints],
  });
  const at = (bone: Bone) => bones[Index[bone]]?.worldPosition;
  const hip = at("leftUpperLeg"), spine = at("spine"), chest = at("chest");
  const leg = legSegmentLengths(bones, "left");
  if (!hip || !spine || !chest || !leg) return;
  const { thigh, calf } = leg;
  function maximum(bone: Bone) {
    const item = rig.skeleton!.bones.find((b) => b.bone === bone);
    return (item?.constraint ?? Rom[bone])?.flexion?.max ?? NaN;
  }
  const ankle = Math.min(maximum("leftFoot"), maximum("rightFoot")) * Q.DEG2RAD;
  const flex = Math.min(maximum("leftUpperLeg"), maximum("rightUpperLeg")) *
    Q.DEG2RAD;
  const bend = Math.min(90, maximum("leftLowerLeg"), maximum("rightLowerLeg")) *
    Q.DEG2RAD;
  if (flex > bend && ankle > 0 && bend > 0) {
    // Measured leg segment lengths and joint ranges.
  } else return;

  // A temporary grip lowers through contact and recovers after release.
  // Its exact wrap is chosen by custody on the balanced shoulder pose.
  const hold = grip && !grip.props.take && !grip.props.stages?.length &&
    grip.props.release && grip.props.back && grip.props.target.type === "site" ? grip.props : undefined;
  if (arm || hold) {
    const { side, recourse, start = "start", back } = arm ? arm.props : hold!;
    const upright = arm?.props.upright;
    const stages = arm?.props.stages ?? [];
    if (!recourse?.includes("lower") || !back || (!stages.length &&
      !hold))
      return;
    const allowLean = !!hold || recourse.includes("lean");
    const shoulder = at(`${side}UpperArm`), elbow = at(`${side}LowerArm`), wristBone = at(`${side}Hand`);
    if (!shoulder || !elbow || !wristBone) return;
    const a = V.distance(shoulder, elbow), b = V.distance(elbow, wristBone);
    const radius = armReachRadius(a, b, { type: "bend", least: 30 });
    const maxArm = a + b - Film.FILM_SITE;
    const resolvedStages: { start: string; end: string; wrist: Frame["position"]; rotation?: Frame["rotation"];
      limit: number; needsLower: boolean
    }[] = [];
    if (hold && hold.target.type === "site" && hold.target.entity) {
      const site = frozen(
        hold.target.entity,
        hold.target.site,
        action.row.entry,
      );
      const socket = rig.sites.get(handSite(side, "grip"));
      if (!site || !socket) return;
      const point = Rigid.prepareRelative(root)(site).position;
      const offset = V.length(socket.frame.position);
      // Keep the entire wrist circle around the handle inside working arm
      // radius so custody can choose any wrap on the balanced shoulder pose.
      resolvedStages.push({
        start: hold.time,
        end: hold.release!,
        wrist: point,
        limit: Math.max(0, radius - offset),
        needsLower: V.distance(shoulder, point) > maxArm - offset && point.y < hip.y,
      });
    }
    for (const stage of stages) {
      if (stage.type !== "goal" || stage.goal.effector.type !== "hand" ||
          stage.goal.effector.side !== side || stage.goal.offset) continue;
      const surface = stage.goal.effector.surface;
      const site = rig.sites.get(handSite(side, surface));
      if (!site || site.bone !== `${side}Hand` || surface === "wrist") continue;
      const t = stage.goal.target;
      const world = t.type === "world"
        ? t.transform
        : t.type === "site" && t.entity && !t.along
          ? frozen(t.entity, t.site, action.row.entry)
          : undefined;
      if (!world) continue;
      const align = stage.goal.align ??
        (t.type === "site" ? "contact" : "frame");
      const contact = align === "contact"
        ? {
            position: world.position,
            rotation: Q.multiply(world.rotation, { x: 0, y: 0, z: 1, w: 0 }),
          }
        : world;
      const wrist = Rigid.prepareRelative(root)(
        Rigid.prepareParent(site.frame)(contact),
      );
      const wPos = wrist.position;
      const limit = armReachRadius(a, b, stage.goal.margin);
      resolvedStages.push({
        start: stage.start,
        end: stage.end ?? stage.start,
        wrist: wPos,
        rotation: wrist.rotation,
        limit: Math.min(maxArm, limit),
        needsLower: V.distance(shoulder, wPos) > limit && wPos.y < hip.y,
      });
    }
    const lowStages = resolvedStages.filter((s) => s.needsLower);
    if (!lowStages.length) return;
    const links = [
      V.subtract(spine, hip),
      V.subtract(chest, spine),
      V.subtract(shoulder, chest),
    ];
    const fullKnee = Math.min(maximum("leftLowerLeg"), maximum("rightLowerLeg")) *
      Q.DEG2RAD;
    const spineMax = (maximum("spine") + maximum("chest")) * Q.DEG2RAD;
    const firstLow = lowStages[0]!;
    const lastLow = lowStages[lowStages.length - 1]!;
    const times = new Map(
      action.row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
    );
    const tStart = times.get(start), tEnd = times.get(upright ?? back);
    const arrival = times.get(firstLow.start), release = times.get(lastLow.end);
    if (tStart !== undefined && tEnd !== undefined && arrival !== undefined && release !== undefined &&
        arrival > tStart && tEnd > release) {
      // Ordered lowering window.
    } else return;
    const balance = trunkBalance(
      rig,
      joints,
      bones,
      arrival - tStart,
      tEnd - release,
      { side, wrist: firstLow.wrist, rotation: firstLow.rotation },
    );
    function poseAt(u: number, pitchRad: number) {
      const knee = u * fullKnee;
      const s = Math.min(
        ankle,
        Math.atan2(thigh * Math.sin(knee), calf + thigh * Math.cos(knee)),
      );
      const t = knee - s;
      const depth = thigh * (1 - Math.cos(t)) + calf * (1 - Math.cos(s));
      const hipDz = calf * Math.sin(s) - thigh * Math.sin(t);
      const maxHipPitch = Math.max(0, flex - t) / lumbopelvicRhythm.pelvisShare;
      const maxSpinePitch = spineMax > 0
        ? spineMax / lumbopelvicRhythm.spinalShare
        : maxHipPitch;
      // A deep planted squat shifts the hips backward (hipDz < 0) and requires
      // counterbalancing forward trunk pitch when lean or a temporary hold is allowed.
      const clampedPitch = allowLean
        ? Math.min(maxHipPitch, maxSpinePitch, Math.max(0, pitchRad))
        : 0;
      let y = hip!.y - depth, z = hip!.z + hipDz;
      for (const [i, factor] of lumbopelvicRhythm.cumulativeShares.entries()) {
        const cos = Math.cos(clampedPitch * factor), sin = Math.sin(clampedPitch * factor), link = links[i]!;
        y += link.y * cos - link.z * sin;
        z += link.y * sin + link.z * cos;
      }
      return {
        depth,
        pitch: clampedPitch / Q.DEG2RAD,
        kneeDeg: knee / Q.DEG2RAD,
        ankleDeg: s / Q.DEG2RAD,
        maxPitch: Math.min(maxHipPitch, maxSpinePitch),
        pos: { x: shoulder!.x, y, z },
      };
    }
    let best: { depth: number; pitch: number; pos: Frame["position"]; excess: number; spread: number; u: number; functional: boolean } | undefined;
    const consider = (u: number, pitchRad: number) => {
      const trial = poseAt(u, pitchRad);
      let functional = true;
      for (const stage of lowStages) {
        const distance = V.distance(trial.pos, stage.wrist);
        if (distance <= stage.limit) {
          if (distance > radius) functional = false;
        } else return;
      }
      const score = balance
        ? balance({
            angleDeg: trial.pitch,
            share: "rhythm",
            shiftZ: 0,
            kneeDeg: trial.kneeDeg,
            ankleDeg: trial.ankleDeg,
          })
        : { excess: 0, spread: Math.abs(trial.pitch) };
      if (score.excess < Infinity) {
        // Admitted balance excess.
      } else return;
      const preferThis = !best
        || score.excess < best.excess
        || (score.excess === best.excess && (
          !allowLean
            ? (trial.pitch < best.pitch || (trial.pitch === best.pitch && (score.spread < best.spread ||
              (score.spread === best.spread && (functional !== best.functional ? functional : u < best.u)))))
            : (score.spread < best.spread || (score.spread === best.spread &&
              (functional !== best.functional ? functional : u < best.u)))
        ));
      if (preferThis) {
        best =
          { depth: trial.depth, pitch: trial.pitch, pos: trial.pos, excess: score.excess, spread: score.spread, u, functional };
      }
    };
    // Bound the chord sagitta of the planted leg and shoulder arcs by
    // the site tolerance, then refine the feasible cell below.
    const cells = (angle: number, radius: number) => Math.max(1, Math.ceil(angle /
      (2 * Math.acos(1 - Film.FILM_SITE / Math.max(radius, Film.FILM_SITE)))));
    const uSteps = cells(fullKnee, thigh + calf);
    const pSteps = allowLean
      ? cells(
          poseAt(0, Infinity).maxPitch,
          links.reduce((sum, p) => sum + V.length(p), 0),
        )
      : 0;
    if (uSteps + pSteps < Infinity) {
      // Representable discretization step count.
    } else return;
    for (let iu = 1; iu <= uSteps; ++iu) {
      const u = iu / uSteps;
      const cap = poseAt(u, Infinity).maxPitch;
      for (let ip = 0; ip <= pSteps; ++ip) consider(u, (cap * ip) / pSteps);
    }
    // Refine the feasible cell down to the compiler's angular resolution.
    // Re-centre on the accepted pair so a shift in one axis can free the other.
    if (best) {
      let du = 1 / uSteps, dp = poseAt(best.u, Infinity).maxPitch / pSteps;
      while (
        Math.max(du * fullKnee, dp) >
        Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD
      ) {
        du /= 2;
        dp /= 2;
        const baseU = best.u, baseP = best.pitch * Q.DEG2RAD;
        for (const u of [baseU - du, baseU, baseU + du]) {
          if (u <= 0 || u > 1) continue;
          if (!allowLean) {
            if (u !== baseU) consider(u, 0);
            continue;
          }
          for (const p of [baseP - dp, baseP, baseP + dp])
            if (u !== baseU || p !== baseP) consider(u, p);
        }
      }
    }
    if (!best) return;
    const firstStage = resolvedStages[0]!;
    const shareEarlier = firstStage !== firstLow &&
      resolvedStages.slice(0, resolvedStages.indexOf(firstLow)).every((st) => V.distance(best!.pos, st.wrist) <= st.limit);
    const riseEnd = shareEarlier ? firstStage.start : firstLow.start;
    const fallStart = lastLow.end;
    const end = upright ?? back;
    if (riseEnd === start || fallStart === end) return;
    const peak = poseAt(best.u, best.pitch * Q.DEG2RAD);
    const bendDeg = balance?.(
      {
        angleDeg: peak.pitch,
        share: "rhythm",
        shiftZ: 0,
        kneeDeg: peak.kneeDeg,
        ankleDeg: peak.ankleDeg,
      },
      true,
    ).bendDeg;
    return {
      type: "trunkCrouch",
      props: {
        start,
        end,
        depth: best.depth,
        pitch: best.pitch,
        ...(bendDeg ? { bendDeg } : {}),
        rise: { start, end: riseEnd },
        fall: { start: fallStart, end },
      },
    };
  }

  const { side, take, stages, target, recourse, time, start = "start" } = grip!.props;
  if (!take || stages?.length !== 2 || target.type !== "site" || !target.entity ||
      (recourse && recourse[0] !== "lower")) return;
  const site = frozen(target.entity, target.site, action.row.entry);
  const socket = rig.sites.get(side === "left" ? "gripLeft" : "gripRight");
  if (!site || !socket) return;
  const frame = Rigid.prepareRelative(root)(site);
  const point = frame.position;
  const shoulder = at(`${side}UpperArm`);
  const elbow = at(`${side}LowerArm`), wrist = at(`${side}Hand`);
  if (!shoulder || !elbow || !wrist) return;
  const a = V.distance(shoulder, elbow), b = V.distance(elbow, wrist);
  const handle = props?.participants?.get(target.entity)?.affordances?.find(
    (h) => h.id === target.site,
  );
  const diameter = (handle?.kind === "handle" || handle?.kind === "rein") && handle.grip === "power" && handle.symmetry === "round" &&
    handle.length && !grip!.props.use ? handle.aperture : undefined;
  const along = Q.rotateVector(frame.rotation, { x: 1, y: 0, z: 0 });
  const verticalShaft = diameter !== undefined && Math.abs(along.y) > 0.5;
  if (point.y >= (verticalShaft ? shoulder.y : hip.y)) return;
  const hand = diameter ? 0 : V.length(socket.frame.position);
  // A transverse power grip rotates the wrist around the shaft. Keep the
  // entire roll circle available so the loaded elbow can fold to a right
  // angle while the wrist solver chooses an attitude for all stages.
  const wristOffset = diameter &&
    Rigid.prepareParent(socket.frame)(transverseGrip(frame, diameter, 1, 0));
  const offset = wristOffset
    ? V.subtract(wristOffset.position, point)
    : { x: 0, y: 0, z: 0 };
  const axial = V.dot(offset, along);
  const ring = V.length(V.addScaled(offset, along, -axial));
  const reach = Math.hypot(a, b);
  const rise = Math.sqrt(Math.max(0, a * a - ring * ring));
  function distance(y: number, z: number, folding = false) {
    const delta = { x: shoulder!.x - point.x, y: y - point.y, z: z - point.z };
    if (!diameter) return V.length(delta);
    const height = V.dot(delta, along);
    const far = Math.hypot(
      height - axial,
      V.length(V.addScaled(delta, along, -height)) + ring,
    );
    if (!folding) return far;
    // A forearm transverse to the shaft leaves its axial rise to the
    // upper arm. Reserve the wrist offset in that arm's reach triangle.
    const excess = (height - axial) * Math.sign(along.y) - rise;
    return Math.max(far, reach + excess);
  }
  if (distance(shoulder.y, shoulder.z, verticalShaft) <= a + b + hand) return;
  // Use the same functional elbow margin as prepareReachLean. The grip
  // solver still has to satisfy the full oriented wrist frame.
  const radius = diameter
    ? reach
    : armReachRadius(a, b, { type: "bend", least: 30 }) + hand;
  const links = [
    V.subtract(spine, hip),
    V.subtract(chest, spine),
    V.subtract(shoulder, chest),
  ];
  // Fold the knee to a right angle as the hip reaches its flexion limit.
  // Use the two-link triangle in prepareTrunkPivot and the 64:28:8
  // lumbopelvic rhythm in prepareTrunk. Only sagittal coordinates change.
  function project(u: number) {
    const knee = u * bend;
    const s = Math.min(
      ankle,
      Math.atan2(thigh * Math.sin(knee), calf + thigh * Math.cos(knee)),
    );
    const t = knee - s;
    const depth = thigh * (1 - Math.cos(t)) + calf * (1 - Math.cos(s));
    const pitch = (u * flex - t) / lumbopelvicRhythm.pelvisShare;
    let y = hip!.y -
      depth, z = hip!.z + calf * Math.sin(s) -
      thigh * Math.sin(t);
    for (const [i, factor] of lumbopelvicRhythm.cumulativeShares.entries()) {
      const cos = Math.cos(pitch * factor), sin = Math.sin(pitch * factor), link = links[i]!;
      y += link.y * cos - link.z * sin;
      z += link.y * sin + link.z * cos;
    }
    return { depth, pitch: pitch / Q.DEG2RAD, distance: distance(y, z, true) };
  }
  let low = 0, high = 1, best = project(high);
  if (best.distance > a + b + hand) return;
  while (
    best.distance <= radius &&
    (high -
    low) * flex > Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD
  ) {
    const mid = (low + high) / 2, trial = project(mid);
    if (trial.distance > radius) low = mid;
    else {
      best = trial;
      high = mid;
    }
  }
  const end = stages[1]!.start;
  return {
    type: "trunkCrouch",
    props: {
      start,
      end,
      depth: best.depth,
      pitch: best.pitch,
      rise: { start, end: time },
      fall: { start: stages[0]!.start, end },
    },
  };
}
