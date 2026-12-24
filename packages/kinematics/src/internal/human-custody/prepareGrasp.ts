import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { limbFitViolation } from "../human-goals/limbFitViolation";
import { rotateSwivelPole } from "../human-goals/rotateSwivelPole";
import { solveContactSpin } from "../human-goals/solveContactSpin";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { ICustodyAction } from "./ICustodyAction";
import type { IHold } from "./IHold";
import { bearingHandle } from "./bearingHandle";
import { gripFrame } from "./gripFrame";
import { handleWraps } from "./handleWraps";
import { heldFrame } from "./heldFrame";
import { prepareApproach } from "./prepareApproach";
import { prepareHeldStages } from "./prepareHeldStages";
import { prepareHoldPath } from "./prepareHoldPath";
import { prepareRigidPath } from "./prepareRigidPath";
import { prepareUseHandle } from "./prepareUseHandle";
import { selectLiftGrip } from "./selectLiftGrip";

export function prepareGrasp(
  context: ICustodyAction,
  request: Extract<IHumanAction.Part, { type: "gripOn" }>["props"],
  held: IHold | undefined,
  rest: Frame | undefined,
  custody: Reader.ICustody[],
  contacts: Reader.IContact[],
  terminal: number,
): IAutoMovieResult<IHold | null, IAutoMovieCompilerFinding, null> {
  const { row, times, props, rigs, arms, base } = context;
  const { target, side, stages, release, back } = request;
  const { performer, action } = row;
  if (target.type !== "site" || target.entity === undefined)
    return motionFailure("motion.custody", "service", target.type,
      "a rigid prop site", "The grip needs a body or material contact solve.");
  const prop: string = target.entity;
  const live = request.take === false &&
    !props.declarations.some((item) => item.id === prop);
  const raw = live
    ? props.carrier?.(prop, target.site, { filmSecond: row.entry })
    : props.sites.get(prop)?.get(target.site);
  if (!raw) return motionFailure("motion.custody", "affordance", target.site,
    "an oriented grip on " + prop, "The prop has no measured handle.", ["target", "site"]);
  if (request.take && release !== undefined) return motionFailure("motion.custody", "parameter", prop,
    "a take without a release", "Only a custody command can end a taken grip.", ["take"]);
  const site = props.participants?.get(prop)?.affordances?.find(
    (s) => s.id === target.site,
  );
  const lowering = request.recourse?.length === 1 && request.recourse[0] === "lower" &&
    !live && !held && !request.take && !stages?.length && release !== undefined && back !== undefined;
  const compatibleGrip = !request.grip || request.grip === site?.grip ||
    ((request.grip === "precision" ||
      request.grip === "power" ||
      request.grip === "hook" ||
      request.grip === "lateral") &&
      (site?.grip === undefined ||
        site.grip === "power" ||
        site.grip === "precision" ||
        site.grip === "hook" ||
        site.grip === "lateral"));
  if (target.along || (request.along !== undefined &&
    request.along !== 0.5) || request.offset ||
      (request.use && (!request.take || held || context.bearing === prop)) ||
      request.elbow || request.digits || request.beneath || (request.recourse?.length &&
        !lowering) ||
      (request.carrierRecourse?.length &&
        context.bearing === prop) || request.arrive === "moving" || request.place ||
      (request.freedom && request.freedom.type !== "fixed") || !compatibleGrip)
    return motionFailure("motion.custody", "service", prop,
      "a rigid grip at the measured centre", "The grip needs an additional grasp or motion law.");
  const start = request.start === undefined
    ? row.entry
    : times.get(request.start);
  const time = times.get(request.time);
  const end = release === undefined ? terminal : times.get(release);
  const returned = back === undefined ? end : times.get(back);
  if (start === undefined || time === undefined || end === undefined || returned === undefined ||
      start < row.interval.start || start >= time || time > row.interval.end || time > end ||
      end > returned || (back !== undefined &&
        (release === undefined ||
        returned <= end)) ||
      (release !== undefined && returned > row.interval.end))
    return motionFailure("motion.custody", "timing", request.time,
      "an ordered approach, grip and opening", "The grip window cannot be bound.");
  if (held && (held.performer !== performer || held.grips.some((g) => g.side === side || g.site === target.site) ||
      (held.paths.at(-1)?.stop ?? held.grips[0]!.start) > time))
    return motionFailure("motion.custody", "conflict", prop,
      "a free hand and a distinct handle", "This grip conflicts with an existing hold.");
  const socket = side === "left" ? "gripLeft" : "gripRight";
  const rig = rigs.get(performer);
  const grip = rig?.sites.get(socket);
  if (!rig || !grip || grip.bone !== side + "Hand") return motionFailure("motion.custody", "reference", socket,
    "a measured socket on the named hand", "The hand has no registered grip frame.", ["side"]);
  const bar = context.bearing === prop && rig.human ? site : undefined;
  let handle: Frame = raw;
  const course = props.bearingCourses?.get(row);
  if (course?.prop === prop && course.handle) handle = course.handle;
  else if (bar?.kind === "handle" && bar.symmetry === "round") {
    const palm = rigs.get(performer)?.sites.get(
      side === "left" ? "palmLeft" : "palmRight",
    );
    const diameter = bar.aperture;
    if (
      !palm ||
      palm.bone !== grip.bone ||
      diameter === undefined ||
      diameter <= 0
    )
      return motionFailure("motion.custody", "affordance", target.site,
        "a palm and a measured round support", "The tangent grip lacks a surface or diameter.");
    handle = bearingHandle(raw, palm.frame, grip.frame, diameter).socket;
  }
  const owner = base(performer, { filmSecond: time });
  if (!owner) return motionFailure("motion.custody", "reference", performer,
    "the posed performer at closure", "The approach has no measured end posture.");
  const entry = held ? heldFrame(held, owner, time, rigs) : rest;
  if (!entry) return motionFailure("motion.custody", "reference", prop,
    "a measured placement at closure", "The prop has no available grip target.");
  const drive = props.drives?.has(prop) && site?.rides
    ? props.drives
    : undefined;
  if (drive && (held ||
    request.take !== false)) return motionFailure("motion.custody", "service", prop,
    "a driven contact without transport", "The moving handle needs its own attachment law.");
  let fitted: IAutoMoviePose | undefined;
  let carry: IHold["paths"][number]["carry"];
  let solvedSwivelDeg: number | undefined;
  let solvedEndSwivelDeg: number | undefined;
  const stationary = request.take === false &&
    !held &&
    !live &&
    !drive &&
    !bar &&
    !stages?.length;
  const free = (request.take ||
    stationary) &&
    !live &&
    !drive &&
    !bar &&
    !request.use &&
    !request.freedom &&
    handle === raw;
  const opposed = request.take && !request.use && !request.freedom && handle === raw &&
    site?.kind === "handle" && site.symmetry === "none" &&
    (site.grip === "hook" ||
      site.grip === "two-hand" ||
      site.grip === "precision" ||
      site.grip === "power");
  const precision = free && (
    ((site?.grip === "precision" ||
      site?.grip === "lateral") &&
      (site.symmetry === "round" ||
      site.symmetry === "half")) ||
    (site?.kind === "rein" && site.symmetry === "round")
  );
  const solids = props.participants?.get(prop)?.shapes;
  const solid = solids?.length === 1
    ? solids[0]
    : solids?.find((shape) => shape.kind === "sphere" && shape.radius > 0 &&
      site?.aperture === 2 * shape.radius && V.equals(shape.transform.position, raw.position));
  const sphere = props.spheres?.get(prop);
  const centre = solid?.kind === "sphere"
    ? solid.transform.position
    : sphere?.centre;
  const radius = solid?.kind === "sphere" ? solid.radius : sphere?.radius;
  const ball = free && site?.kind === "handle" && site.symmetry === "round" && radius !== undefined &&
    radius > 0 && site.aperture === 2 * radius && centre !== undefined && V.equals(centre, raw.position);
  const diameter = free && !ball && site?.kind === "handle" && site.symmetry === "round" &&
    (site.grip === "power" || site.grip === "hook") && site.aperture && site.aperture > 0 ? site.aperture : undefined;
  const opposedCarry = site?.kind === "handle" && site.symmetry === "none" && (opposed || request.use)
    ? target.site
    : undefined;
  const prepared = precision || ball || diameter || opposed || request.use
    ? prepareHeldStages(context, owner, prop, entry, time, stages, opposedCarry)
    : undefined;
  if (prepared && !prepared.success) return prepared;
  const carryLocal = request.take && !held && prepared && prepared.value.length > 1 ? (() => {
    const last = prepared.value.at(-1)!;
    const atLast = base(performer, { filmSecond: last.time, side: "left" }) ?? owner;
    const relative = Rigid.prepareRelative(atLast.root);
    return { time: last.time, pose: relative(last.pose),
      carrySocket: last.carrySocket && relative(last.carrySocket) };
  })() : undefined;
  const extraFrames = request.take && !live && !drive && !bar
    ? context.futureKeys?.(prop, side, carryLocal)
    : undefined;
  if (request.use) {
    const use = prepareUseHandle(
      rig,
      owner,
      side,
      action,
      entry,
      raw,
      grip.frame,
      props.sites.get(prop)?.get(request.use.tip),
      request.use,
      site?.symmetry,
      site?.aperture,
      prepared?.value,
      context,
      extraFrames,
    );
    if (!use.success) return use;
    handle = use.value.handle;
    fitted = use.value.pose;
    solvedSwivelDeg = use.value.swivelDeg;
    if (use.value.solvedSpins && context.solvedSpins) {
      for (const [stage, angle] of use.value.solvedSpins)
        context.solvedSpins.set(stage, angle);
    }
    const last = stages?.at(-1);
    if (prepared && last?.type === "goal" &&
        (last.goal.target.type === "proportional" ||
          (last.goal.target.type === "place" &&
          last.goal.target.name === "carry")) &&
        use.value.poses.length === prepared.value.length && use.value.poses.length >= 3)
      carry = { start: prepared.value.at(-2)!.time, end: prepared.value.at(-1)!.time,
        opening: use.value.poses.at(-2)!, closure: use.value.poses.at(-1)! };
  } else if (prepared) {
    // Use the true measured handle diameter even on stationary round holds
    // so reach checks never become half-diameter optimistic. When no explicit
    // bar station is requested, allow the coupled solver to slide strictly
    // inside the declared handle length minus measured hand breadth.
    const idxBone = owner.bones?.[Index[`${side}IndexProximal`]];
    const litBone = owner.bones?.[Index[`${side}LittleProximal`]];
    const measuredBreadth = idxBone && litBone
      ? V.distance(idxBone.worldPosition, litBone.worldPosition) * 1.25
      : undefined;
    const handBreadth = rig.measures?.get("handBreadth") ?? measuredBreadth;
    const maxAlong = diameter !== undefined && request.along === undefined && target.along === undefined &&
      site?.length !== undefined && handBreadth !== undefined && handBreadth > 0 && site.length > handBreadth
      ? (site.length - handBreadth) / 2
      : undefined;
    const transitionChecks: { readonly basePose: IAutoMoviePose; readonly restPose: IAutoMoviePose; readonly u: number }[] = [];
    if (stationary && rig.skeleton) {
      const skeletonId = rig.skeleton.id;
      const poseOf = (
        actor: Reader.ISubject | undefined,
      ): IAutoMoviePose | undefined =>
        actor
          ? (actor.motion?.pose ?? { skeleton: skeletonId, root: null, joints: [] })
          : undefined;
      if (start < time) {
        const restPose = poseOf(base(performer, { filmSecond: start }));
        if (restPose) {
          for (const u of [0.25, 0.4, 0.5, 0.6, 0.75]) {
            const basePose = poseOf(
              base(performer, { filmSecond: start + (time - start) * (1 - u) }),
            );
            if (basePose) transitionChecks.push({ basePose, restPose, u });
          }
        }
      }
      if (back !== undefined && returned > end) {
        const restPose = poseOf(
          base(performer, { filmSecond: returned, side: "left" }),
        );
        if (restPose) {
          for (const u of [0.25, 0.4, 0.5, 0.6, 0.75]) {
            const basePose = poseOf(
              base(performer, { filmSecond: end + (returned - end) * u }),
            );
            if (basePose) transitionChecks.push({ basePose, restPose, u });
          }
        }
      }
    }
    const choice = selectLiftGrip(
      context,
      rig,
      side,
      owner,
      grip.frame,
      raw,
      prepared.value,
      !!ball,
      diameter,
      !!opposed,
      precision && site?.symmetry === "round",
      extraFrames,
      maxAlong,
      transitionChecks.length ? transitionChecks : undefined,
    );
    if (
      choice.status === "missingEvidence" &&
      rig.human &&
      rig.skeleton &&
      rig.resolve
    ) {
      return motionFailure(
        "motion.custody",
        "reference",
        choice.target,
        "complete articulated bones for grip selection",
        choice.reason,
        ["target", "site"],
        {
          termination: "missingEvidence",
          witness: { task: `liftGrip:${target.site}` },
        },
      );
    }
    if (
      choice.status === "undecided" &&
      rig.human &&
      rig.skeleton &&
      rig.resolve
    ) {
      const shoulder = owner.bones?.[Index[`${side}UpperArm`]];
      const point = Rigid.prepareCompose(entry)(raw).position;
      const distance = shoulder &&
        V.distance(Rigid.preparePoint(owner.root)(shoulder.worldPosition), point);
      const reach = distance === undefined
        ? ""
        : ` at ${distance.toFixed(3)} m from the shoulder`;
      return motionFailure("motion.custody", "reach", target.site, "a rigid grip throughout the lift and carry",
        `The arm cannot retain one attachment${reach} through ${prepared.value.length} lift keys and ${extraFrames?.length ?? 0} subsequent targets (${choice.reason}).`, ["target", "site"],
        {
          termination: choice.termination ?? "exhausted",
          witness: choice.witness ?? {
            filmSecond: choice.keyTime,
            task: `liftGrip:${target.site}`,
            ...(choice.positionErrorMetres > 0 ? { positionMetres: choice.positionErrorMetres } : {}),
            ...(choice.romExcessDegrees > 0 ? { romExcessDegrees: choice.romExcessDegrees } : {}),
            ...(distance !== undefined ? { measured: distance, unit: "m" } : {}),
            iterations: choice.triedCandidates,
          },
        });
    }
    if (choice.status === "admitted") {
      handle = choice.handle;
      fitted = choice.poses[0];
      solvedSwivelDeg = choice.swivelDeg;
      solvedEndSwivelDeg = choice.endSwivelDeg;
      if (choice.solvedSpins && context.solvedSpins) {
        for (const [stage, angle] of choice.solvedSpins)
          context.solvedSpins.set(stage, angle);
      }
      // After the vertical lift a free transfer to the carrying posture
      // follows the arm. Preserve the two exact, rigid attachment endpoints.
      const last = stages?.at(-1);
      if (last?.type === "goal" &&
          (last.goal.target.type === "proportional" ||
            (last.goal.target.type === "place" &&
            last.goal.target.name === "carry")) &&
          choice.poses.length === prepared.value.length && choice.poses.length >= 3)
        carry = { start: prepared.value.at(-2)!.time, end: prepared.value.at(-1)!.time,
          opening: choice.poses.at(-2)!, closure: choice.poses.at(-1)! };
    }
  }
  const rowing = live && context.rowing?.hull === prop
    ? context.rowing
    : undefined;
  const bars = live && context.handlebars?.id === prop
    ? context.handlebars
    : undefined;
  // An overhand scull grip points the fingers down, with the hand's
  // transverse axis along the loom. The oarlock carries both axes.
  const grasp = bars ? Q.multiply(bars.overhand(side), grip.frame.rotation) : rowing && Q.multiply(Q.multiply(
    Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(side === "left" ? 90 : -90),
    Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(-90)), grip.frame.rotation);
  const carried = (instant: Reader.IInstant): Frame | undefined => {
    const frame = props.carrier?.(prop, target.site, instant);
    return frame && grasp
      ? {
          position: frame.position,
          rotation: Q.multiply(frame.rotation, grasp),
        }
      : frame;
  };
  const atHandle = (instant: Reader.IInstant) => live
    ? carried(instant)
    : drive
      ? drive.at(prop, target.site, instant, entry)
      : Rigid.prepareCompose(entry)(handle);
  const targetFrame = atHandle({ filmSecond: time });
  if (!targetFrame) return motionFailure("motion.custody", "reference", target.site,
    "the handle at closure", "A driven handle has no frame.");
  // A temporary supporting grip follows the hand already moving the prop,
  // blending in from entry and back to rest after release without taking custody.
  if (held && request.take !== true && !stages?.length && release !== undefined) {
    const opening = base(performer, { filmSecond: start });
    const from = opening && gripFrame(rigs, opening, side);
    if (!from) return motionFailure("motion.custody", "reference", side,
      "a measured opening grip", "The supporting hand has no entry pose.");
    const exitOwner = back !== undefined
      ? base(performer, { filmSecond: returned, side: "left" })
      : undefined;
    const to = back !== undefined
      ? exitOwner && gripFrame(rigs, exitOwner, side)
      : undefined;
    if (back !== undefined && !to) return motionFailure("motion.custody", "reference", back,
      "a return posture", "The return frame is missing.");
    const lead = held.grips[0]!;
    const candidates: Frame[] = site?.kind === "handle" && site.symmetry === "none"
      ? handleWraps(side, handle, { includeRaw: true })
      : site?.kind === "handle" && site.symmetry === "half"
        ? [
            handle,
            {
              position: handle.position,
              rotation: Q.multiply(handle.rotation, { x: 1, y: 0, z: 0, w: 0 }),
            },
          ]
        : [handle];
    let offset = Rigid.prepareRelative(lead.local)(candidates[0]!);
    const resolveFollow = (candidates.length > 1 || (site?.kind === "handle" && site.symmetry === "round")) &&
      rig.skeleton && rig.human ? (
      leadAt: (instant: Reader.IInstant) => Reader.ISubject | undefined,
    ) => {
      const fit = prepareLimbFit(rig, `${side}Arm`);
      if (!fit) return;
      const parent = Rigid.prepareParent(grip.frame);
      const elbow = Index[`${side}LowerArm`];
      const shoulderIndex = Index[`${side}UpperArm`];
      const checkTimes: Reader.IInstant[] = [{ filmSecond: time }];
      if (end > time) {
        checkTimes.push({ filmSecond: (time + end) / 2 });
        checkTimes.push({ filmSecond: end, side: "left" });
      }
      const samples = checkTimes.map((instant) => {
        const actor = leadAt(instant);
        const carrying = actor && gripFrame(rigs, actor, lead.side);
        const middle = actor?.bones?.[elbow];
        return actor && actor.bones && carrying && middle
          ? { actor, bones: actor.bones, carrying, bend: Rigid.preparePoint(actor.root)(middle.worldPosition) }
          : undefined;
      }).filter((item): item is NonNullable<typeof item> => item !== undefined);
      if (!samples.length) return;
      let options = candidates;
      const first = samples[0]!;
      const worldHandle = Rigid.prepareCompose(first.carrying)(Rigid.prepareRelative(lead.local)(handle));
      let baseDeg = 0;
      if (site?.kind === "handle" && site.symmetry === "none") {
        options = handleWraps(side, handle, { includeRaw: true, world: worldHandle, elbow: first.bend });
      } else if (site?.kind === "handle" && site.symmetry === "round") {
        const shoulder = first.bones[shoulderIndex];
        const aim = shoulder ? Rigid.prepareRelative(worldHandle)({
          position: Rigid.preparePoint(first.actor.root)(shoulder.worldPosition), rotation: first.actor.root.rotation,
        }).position : { x: 0, y: 1, z: 0 };
        baseDeg = Math.atan2(aim.z, aim.y) / Q.DEG2RAD;
        const roll = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
        options = [baseDeg, baseDeg + 180, baseDeg + 90, baseDeg - 90].map((
          deg,
        ) => ({
          position: handle.position, rotation: Q.multiply(handle.rotation, roll(deg)),
        }));
      }
      const candidateViolation = (candidate: Frame): number => {
        const localOffset = Rigid.prepareRelative(lead.local)(candidate);
        let worst = 0;
        for (const sample of samples) {
          const wrist = parent(Rigid.prepareCompose(sample.carrying)(localOffset));
          const pose = sample.actor.motion?.pose ?? { skeleton: rig.skeleton!.id, root: null, joints: [] };
          const res = fit(sample.actor.root, pose, sample.bones, {
            point: wrist.position, rotation: wrist.rotation,
            bend: sample.bend, reach: "exact", contact: grip.frame.position,
          }, action);
          worst = Math.max(worst, limbFitViolation(res));
        }
        return worst;
      };
      for (const candidate of options) {
        if (candidateViolation(candidate) === 0) {
          offset = Rigid.prepareRelative(lead.local)(candidate);
          return;
        }
      }
      if (site?.kind === "handle" && site.symmetry === "round") {
        const roll = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
        const chosen = solveContactSpin(-180, 180, baseDeg, (deg) =>
          candidateViolation({ position: handle.position, rotation: Q.multiply(handle.rotation, roll(deg)) }));
        if (chosen !== undefined) {
          offset = Rigid.prepareRelative(lead.local)({
            position: handle.position, rotation: Q.multiply(handle.rotation, roll(chosen)),
          });
          return;
        }
      }
      if (site?.kind === "handle" && site.symmetry === "none") {
        const baseWrap = handleWraps(side, { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() })[0]!.rotation;
        const spinY = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
        const chosen = solveContactSpin(-180, 180, 0, (deg) =>
          candidateViolation({
            position: handle.position,
            rotation: Q.multiply(handle.rotation, Q.multiply(spinY(deg), baseWrap)),
          }));
        if (chosen !== undefined) {
          offset = Rigid.prepareRelative(lead.local)({
            position: handle.position,
            rotation: Q.multiply(handle.rotation, Q.multiply(spinY(chosen), baseWrap)),
          });
          return;
        }
      }
    } : undefined;
    const { share } = Sampling.prepareMinimumJerk();
    arms.push({
      performer,
      action,
      side,
      start,
      end: returned,
      station: target.site,
      follows: lead.side,
      base: (instant) => base(performer, instant),
      resolveFollow,
      freeArm: start < time && (back === undefined || end < returned)
        ? {
            arrival: time,
            release: end,
            fixed: false,
            base: (instant) => base(performer, instant),
          }
        : undefined,
      at(instant, posed) {
        const carrying = gripFrame(rigs, posed, lead.side);
        if (!carrying) return null;
        const goal = Rigid.prepareCompose(carrying)(offset);
        const t = instant.filmSecond;
        if (t >= time && t <= end) return goal;
        if (t < time) {
          const u = share((t - start) / (time - start));
          return {
            position: V.prepareLerp(from.position, goal.position)(u),
            rotation: Q.prepareSlerp(from.rotation, goal.rotation)(u),
          };
        }
        if (!to || returned <= end) return goal;
        const u = share((t - end) / (returned - end));
        return {
          position: V.prepareLerp(goal.position, to.position)(u),
          rotation: Q.prepareSlerp(goal.rotation, to.rotation)(u),
        };
      },
    });
    if (time < end) contacts.push({ performer, action, part: side === "left" ? "leftHand" : "rightHand",
      kind: "grip", counterpart: prop, start: time, end,
      support: { kind: "prop", subject: prop, point: target.site, carries: false } });
    return { success: true, value: null };
  }
  // A supporting grip follows the hand already moving the prop. A new
  // transport path here would replace the lead wrist's own reach.
  if (
    held &&
    held.paths.every((p) => p.stop <= start) &&
    request.take === false &&
    !stages?.length &&
    release === undefined
  ) {
    const opening = base(performer, { filmSecond: start });
    const from = opening && gripFrame(rigs, opening, side);
    if (!from) return motionFailure("motion.custody", "reference", side,
      "a measured opening grip", "The supporting hand has no entry pose.");
    const lead = held.grips[0]!;
    const candidates: Frame[] = site?.kind === "handle" && site.symmetry === "none"
      ? handleWraps(side, handle, { includeRaw: true })
      : site?.kind === "handle" && site.symmetry === "half"
        ? [
            handle,
            {
              position: handle.position,
              rotation: Q.multiply(handle.rotation, { x: 1, y: 0, z: 0, w: 0 }),
            },
          ]
        : [handle];
    let offset = Rigid.prepareRelative(lead.local)(candidates[0]!);
    const support = {
      side,
      site: target.site,
      local: candidates[0]!,
      start: time,
      end,
      supporting: true as const,
    };
    const nextPathStart = (): number => held.paths.find((p) => p.start > start)?.start ??
      Infinity;
    const resolveFollow = (candidates.length > 1 || (site?.kind === "handle" && site.symmetry === "round")) &&
      rig.skeleton && rig.human ? (
      leadAt: (instant: Reader.IInstant) => Reader.ISubject | undefined,
    ) => {
      const fit = prepareLimbFit(rig, `${side}Arm`);
      if (!fit) return;
      const parent = Rigid.prepareParent(grip.frame);
      const elbow = Index[`${side}LowerArm`];
      const shoulderIndex = Index[`${side}UpperArm`];
      const checkEnd = Math.min(row.interval.end, support.end, nextPathStart());
      const checkTimes: Reader.IInstant[] = [{ filmSecond: time }];
      if (checkEnd > time) {
        checkTimes.push({ filmSecond: (time + checkEnd) / 2 });
        checkTimes.push({ filmSecond: checkEnd, side: "left" });
      }
      const samples = checkTimes.map((instant) => {
        const actor = leadAt(instant);
        const carrying = actor && gripFrame(rigs, actor, lead.side);
        const middle = actor?.bones?.[elbow];
        return actor && actor.bones && carrying && middle
          ? { actor, bones: actor.bones, carrying, bend: Rigid.preparePoint(actor.root)(middle.worldPosition) }
          : undefined;
      }).filter((item): item is NonNullable<typeof item> => item !== undefined);
      if (!samples.length) return;
      let options = candidates;
      const first = samples[0]!;
      const worldHandle = Rigid.prepareCompose(first.carrying)(Rigid.prepareRelative(lead.local)(handle));
      let baseDeg = 0;
      if (site?.kind === "handle" && site.symmetry === "none") {
        options = handleWraps(side, handle, { includeRaw: true, world: worldHandle, elbow: first.bend });
      } else if (site?.kind === "handle" && site.symmetry === "round") {
        const shoulder = first.bones[shoulderIndex];
        const aim = shoulder ? Rigid.prepareRelative(worldHandle)({
          position: Rigid.preparePoint(first.actor.root)(shoulder.worldPosition), rotation: first.actor.root.rotation,
        }).position : { x: 0, y: 1, z: 0 };
        baseDeg = Math.atan2(aim.z, aim.y) / Q.DEG2RAD;
        const roll = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
        options = [baseDeg, baseDeg + 180, baseDeg + 90, baseDeg - 90].map((
          deg,
        ) => ({
          position: handle.position, rotation: Q.multiply(handle.rotation, roll(deg)),
        }));
      }
      const candidateViolation = (candidate: Frame): number => {
        const localOffset = Rigid.prepareRelative(lead.local)(candidate);
        let worst = 0;
        for (const sample of samples) {
          const wrist = parent(Rigid.prepareCompose(sample.carrying)(localOffset));
          const pose = sample.actor.motion?.pose ?? { skeleton: rig.skeleton!.id, root: null, joints: [] };
          const res = fit(sample.actor.root, pose, sample.bones, {
            point: wrist.position, rotation: wrist.rotation,
            bend: sample.bend, reach: "exact", contact: grip.frame.position,
          }, action);
          worst = Math.max(worst, limbFitViolation(res));
        }
        return worst;
      };
      const accept = (chosen: Frame): void => {
        support.local = chosen;
        offset = Rigid.prepareRelative(lead.local)(chosen);
      };
      for (const candidate of options) {
        if (candidateViolation(candidate) === 0) {
          accept(candidate);
          return;
        }
      }
      if (site?.kind === "handle" && site.symmetry === "round") {
        const roll = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
        const chosen = solveContactSpin(-180, 180, baseDeg, (deg) =>
          candidateViolation({ position: handle.position, rotation: Q.multiply(handle.rotation, roll(deg)) }));
        if (chosen !== undefined) {
          accept({ position: handle.position, rotation: Q.multiply(handle.rotation, roll(chosen)) });
          return;
        }
      }
      if (site?.kind === "handle" && site.symmetry === "none") {
        const baseWrap = handleWraps(side, { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() })[0]!.rotation;
        const spinY = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
        const chosen = solveContactSpin(-180, 180, 0, (deg) =>
          candidateViolation({
            position: handle.position,
            rotation: Q.multiply(handle.rotation, Q.multiply(spinY(deg), baseWrap)),
          }));
        if (chosen !== undefined) {
          accept({ position: handle.position, rotation: Q.multiply(handle.rotation, Q.multiply(spinY(chosen), baseWrap)) });
          return;
        }
      }
    } : undefined;
    held.grips.push(support);
    const { share } = Sampling.prepareMinimumJerk();
    arms.push({
      performer, action, side, start, get end() { return Math.min(support.end, nextPathStart()); },
      station: target.site, follows: lead.side,
      base: (instant) => base(performer, instant),
      ...(start < time ? {
        freeArm: {
          arrival: time,
          get release() { return Math.min(support.end, nextPathStart()); },
          base: (instant) => base(performer, instant),
        },
      } : {}),
      resolveFollow,
      at(instant, posed) {
        const carrying = gripFrame(rigs, posed, lead.side);
        if (!carrying) return null;
        const goal = Rigid.prepareCompose(carrying)(offset);
        if (instant.filmSecond >= time) return goal;
        const u = share((instant.filmSecond - start) / (time - start));
        return { position: V.prepareLerp(from.position, goal.position)(u),
          rotation: Q.prepareSlerp(from.rotation, goal.rotation)(u) };
      },
    });
    return { success: true, value: held };
  }
  let seated: Reader.ISubject | undefined = drive && context.handlebars?.id === prop
    ? context.handlebars.seated
    : bars?.seated;
  if (rowing) {
    const posed = seated ?? owner;
    const station = props.carrier?.(prop, rowing.seat, { filmSecond: time });
    const seat = posed.bones && rigSite(rig, posed.bones, "seat");
    const shoulder = posed.bones?.[Index[side === "left"
      ? "leftUpperArm"
      : "rightUpperArm"]];
    const elbow = posed.bones?.[Index[side === "left"
      ? "leftLowerArm"
      : "rightLowerArm"]];
    const wrist = posed.bones?.[Index[side === "left"
      ? "leftHand"
      : "rightHand"]];
    if (!station || !seat || !shoulder || !elbow || !wrist)
      return motionFailure("motion.custody", "reference", prop,
        "a measured seat and arm", "The rower's attachment is unavailable.");
    const rotation = posed.root.rotation;
    const position = V.subtract(
      station.position,
      Q.rotateVector(rotation, seat.position),
    );
    const root = seated?.root ?? { position, rotation };
    const reach = V.distance(shoulder.worldPosition, elbow.worldPosition) +
      V.distance(elbow.worldPosition, wrist.worldPosition) + V.length(grip.frame.position);
    const distance = V.distance(
      Rigid.preparePoint(root)(shoulder.worldPosition),
      targetFrame.position,
    );
    if (distance > reach) return motionFailure("motion.custody", "reach", distance,
      "an oar handle within " + reach + " m of the shoulder",
      `The handle is ${distance} m from the shoulder at the catch using the ${seated ? "projected" : "unadjusted"} seat.`, ["target", "site"]);
    seated = { ...posed, root };
  }
  const gripParent = Rigid.prepareParent(grip.frame);
  const { share: swivelShare } = Sampling.prepareMinimumJerk();
  const rampStart = prepared?.value[0]?.time;
  const rampEnd = prepared?.value.length === 2
    ? prepared.value[1]!.time
    : undefined;
  const solvedBend = solvedSwivelDeg !== undefined || solvedEndSwivelDeg !== undefined
    ? (instant: Reader.IInstant, actor: Reader.ISubject, gripWorld: Frame) => {
      const startDeg = solvedSwivelDeg ?? 0;
      let deg = startDeg;
      if (
        solvedEndSwivelDeg !== undefined && rampStart !== undefined && rampEnd !== undefined && rampEnd > rampStart
      ) {
        const u = swivelShare(Math.max(0, Math.min(1, (instant.filmSecond - rampStart) / (rampEnd - rampStart))));
        deg = startDeg + MathOps.shortestDegrees(solvedEndSwivelDeg - startDeg) * u;
      }
      return rotateSwivelPole(actor, side, gripParent(gripWorld).position, deg);
    }
    : undefined;
  const clearPropShapes = course?.prop === prop
    ? props.participants?.get(prop)?.shapes
    : undefined;
  const approach = prepareApproach(
    context,
    side,
    start,
    time,
    targetFrame,
    (request.take || bar || stationary) && !live && !drive ? owner : seated,
    fitted,
    course?.prop === prop ? course.bend : solvedBend,
    clearPropShapes?.length
      ? { frame: entry, shapes: clearPropShapes }
      : undefined,
  );
  if (!approach.success) return approach;
  // The performance ends on its left limit. The hand arrives but no
  // outgoing grip is displayed at a closure on that boundary.
  if (time === terminal && !stages?.length)
    return { success: true, value: null };
  if (release !== undefined || (request.take === false && !held)) {
    if (held || stages?.length) return motionFailure("motion.custody", "service", prop,
      "a stationary contact", "The temporary grip needs a moving support.");
    if (time < end) {
      arms.push({
        performer,
        action,
        side,
        start: time,
        end,
        station: target.site,
        bend: solvedBend,
        at: (instant) =>
          drive || live ? (atHandle(instant) ?? null) : targetFrame,
      });
      contacts.push({
        performer,
        action,
        part: side === "left" ? "leftHand" : "rightHand",
        kind: "grip",
        counterpart: prop,
        start: time,
        end,
        support: {
          kind: "prop",
          subject: prop,
          point: target.site,
          carries: false,
        },
      });
    }
    if (back !== undefined) {
      const exit = base(performer, { filmSecond: returned, side: "left" });
      if (!exit) return motionFailure("motion.custody", "reference", back,
        "a return posture", "The return frame is missing.");
      const final = drive || live
        ? atHandle({ filmSecond: end, side: "left" })
        : targetFrame;
      if (!final) return motionFailure("motion.custody", "reference", target.site,
        "the handle at release", "A driven handle has no release frame.");
      const read = prepareRigidPath([
        { time: end, pose: final },
        {
          time: returned,
          pose: Rigid.prepareCompose(exit.root)(approach.value),
        },
      ])!;
      const closure = exit.motion?.pose ??
        (rig.skeleton &&
        { skeleton: rig.skeleton.id, root: null, joints: [] });
      arms.push({
        performer,
        action,
        side,
        start: end,
        end: returned,
        carry: stationary && fitted && closure
          ? { start: end, end: returned, opening: fitted, closure }
          : undefined,
        at: (instant) => read(instant.filmSecond),
      });
    }
    return { success: true, value: null };
  }
  const hold: IHold = held ?? {
    index: custody.length, prop, performer, round: request.use?.round === true ? true : undefined,
    grips: [], paths: [], requiredUntil: time,
  };
  const keys = prepared ??
    prepareHeldStages(context, owner, prop, entry, time, stages);
  if (!keys.success) return keys;
  const placedKeys = keys.value.some((k) => k.carrySocket)
    ? keys.value.map((k) =>
        k.carrySocket
          ? { ...k, pose: Rigid.prepareParent(handle)(k.carrySocket) }
          : k,
      )
    : keys.value;
  const moved = prepareHoldPath(
    hold,
    row,
    placedKeys,
    false,
    base,
    carry,
    solvedBend,
  );
  if (!moved.success) return moved;
  hold.grips.push({ side, site: target.site, local: handle, start: time, end });
  if (!held) custody.push({ interval: { start: time, end }, prop, carrier: performer,
    site: socket, bone: grip.bone, moving: false, frame: Rigid.inverse(handle) });
  return { success: true, value: hold };
}
