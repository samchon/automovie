import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Range } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareGripGoals } from "../human-action/prepareGripGoals";
import type { IArmTrack } from "../human-custody/IArmTrack";
import type { IHold } from "../human-custody/IHold";
import { gripFrame } from "../human-custody/gripFrame";
import { handleWraps } from "../human-custody/handleWraps";
import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import type { IArmSwivelKey } from "../human-goals/IArmSwivelKey";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { rotateSwivelPole } from "../human-goals/rotateSwivelPole";
import { solveArmSwivelConstraint } from "../human-goals/solveArmSwivelConstraint";
import { motionFailure } from "../motion/motionFailure";
import type { IWearTransfer } from "./IWearTransfer";
import { measureOverHeadClearance } from "./measureOverHeadClearance";
import { prepareWearSeat } from "./prepareWearSeat";
import { wearContactPart } from "./wearContactPart";
import { wearFrame } from "./wearFrame";

/**
 * Prepare an overhead shell donning/doffing (`dressHelmet`) or two-hand
 * neck-loop placement (`placeOverHead` / `medal-over-head`) with crown-clearing
 * apex, seat alignment, custody transfer, and smooth arm withdrawal.
 */
export function prepareOverHead(
  context: IGoalContext,
  row: Reader.IAction,
  part: OverHeadPart,
  custody: readonly Reader.ICustody[],
  held?: ReadonlyMap<string, IHold>,
): IAutoMovieResult<IWearTransfer, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { rigs, props, base, terminal } = context;
  const p = part.props;
  const isNeckLoop = "type" in p && p.type === "neckLoop";
  const prop = p.prop;
  const wearSite = "type" in p ? "wear" : p.wear;
  const direction = "type" in p ? "on" : (p.direction ?? "on");
  const wearerId = p.partner ?? performer;

  const declaration = context.declarations.get(prop);
  if (!declaration || declaration.soft || declaration.tracks?.length ||
      declaration.fixed || declaration.mounted || declaration.mate) {
    return motionFailure(
      "motion.dressing",
      "service",
      prop,
      "a rigid wearable prop",
      "An overhead transfer requires a rigid wearable prop.",
      ["prop"],
    );
  }

  const times = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const start = row.entry;
  const lifted = times.get(p.times.lifted);
  const placed = times.get(p.times.placed);
  const release = times.get(p.times.release);
  const end = row.interval.end;
  if (
    lifted === undefined || placed === undefined || release === undefined ||
    row.interval.start > start || start >= lifted || lifted >= placed ||
    placed > release || release > end || end > terminal
  ) {
    return motionFailure(
      "motion.dressing",
      "timing",
      prop,
      "strictly ordered start, lifted, placed and release instants",
      "The overhead dressing clock is incomplete, collapsed or outside the action.",
      ["times"],
    );
  }

  const matches = custody.filter((item) => item.prop === prop &&
    item.interval.start <= start && item.interval.end > start);
  const previous = matches[0];
  if (!previous || matches.length !== 1 || previous.moving || previous.interval.end !== terminal ||
      custody.some((item) => item !== previous && item.prop === prop && item.interval.end > start)) {
    return motionFailure(
      "motion.dressing",
      "conflict",
      prop,
      "one continuing rigid attachment",
      "The overhead wearable lacks unique custody at entry.",
      ["prop"],
    );
  }

  if (direction !== "on") {
    return motionFailure(
      "motion.dressing",
      "service",
      prop,
      "an overhead donning transfer",
      "Overhead shell removal requires an explicit doffing target.",
      ["prop"],
    );
  }

  const owner = base(performer, { filmSecond: start });
  if (!owner) {
    return motionFailure(
      "motion.dressing",
      "reference",
      performer,
      "a posed actor at entry",
      "The dresser has no entry pose.",
      ["prop"],
    );
  }

  // Gather active grip(s) holding the prop at entry.
  const carried = held?.get(prop);
  const activeGrips: { readonly side: AutoMovieHumanSide; readonly site: string; readonly local: Frame }[] = [];
  if (carried && carried.performer === performer && carried.grips.length > 0) {
    for (const g of carried.grips) {
      if (g.start <= start && g.end > start) {
        activeGrips.push({ side: g.side, site: g.site, local: g.local });
      }
    }
  } else if (previous.carrier === performer &&
      (previous.site === "gripLeft" || previous.site === "gripRight")) {
    const side: AutoMovieHumanSide = previous.site === "gripLeft"
      ? "left"
      : "right";
    activeGrips.push({
      side,
      site: wearSite,
      local: Rigid.inverse(previous.frame),
    });
  }
  if (!activeGrips.length) {
    return motionFailure(
      "motion.dressing",
      "reference",
      prop,
      "one or two hands holding the wearable at entry",
      "The overhead wearable is not held by the dresser at entry.",
      ["prop"],
    );
  }

  const primaryGrip = activeGrips[0]!;
  const primaryHand = gripFrame(rigs, owner, primaryGrip.side);
  if (!primaryHand) {
    return motionFailure(
      "motion.dressing",
      "reference",
      performer,
      "a measured grip socket at entry",
      "The holding hand lacks a measured grip frame.",
      ["prop"],
    );
  }
  const carriedPath = carried?.paths.at(-1);
  const entryPose: Frame = carriedPath && carriedPath.stop <= start
    ? carriedPath.at(start, owner)
    : Rigid.prepareCompose(primaryHand)(Rigid.inverse(primaryGrip.local));

  // Resolve target seat (crown for shell, nape for neckLoop) and crown clearance frame.
  const targetSite = isNeckLoop ? "nape" : "crown";
  const bound = prepareWearSeat(
    context,
    performer,
    previous,
    { type: "wear", on: { type: "site", entity: wearerId, site: targetSite } },
    wearSite,
    placed,
    release,
  );
  if (!bound.success) return bound;
  const seat = bound.value;

  const ownerAtLifted = base(performer, { filmSecond: lifted });
  if (!ownerAtLifted) {
    return motionFailure(
      "motion.dressing",
      "reference",
      performer,
      "a posed actor at the lifted apex",
      "The dresser has no pose at the lifted instant.",
      ["times", "lifted"],
    );
  }
  const crownAtLifted = wearFrame(
    context,
    ownerAtLifted,
    { filmSecond: lifted },
    { type: "site", entity: wearerId, site: "crown" },
    previous,
  );
  if (!crownAtLifted.success) return crownAtLifted;

  const upAxis = V.normalize(
    Q.rotateVector(crownAtLifted.value.rotation, { x: 0, y: 1, z: 0 }),
  );
  const clearance = measureOverHeadClearance(
    props,
    prop,
    wearSite,
    seat.landing,
    upAxis,
  );
  const wearLocal = props.sites.get(prop)?.get(wearSite);
  const liftedGoal: Frame = {
    position: V.addScaled(crownAtLifted.value.position, upAxis, clearance),
    rotation: wearLocal
      ? Rigid.prepareCompose(seat.landing)(wearLocal).rotation
      : seat.landing.rotation,
  };
  const liftedPose: Frame = wearLocal
    ? Rigid.prepareParent(wearLocal)(liftedGoal)
    : liftedGoal;

  const move = prepareRigidPath([
    { time: start, pose: entryPose },
    { time: lifted, pose: liftedPose },
    { time: placed, pose: seat.landing },
  ]);
  if (!move) {
    return motionFailure(
      "motion.dressing",
      "timing",
      prop,
      "strictly ordered overhead key poses",
      "Could not construct the overhead lifting and seating trajectory.",
      ["times"],
    );
  }

  const wearerRig = rigs.get(seat.carrier);
  const bearingPart = wearerRig
    ? wearContactPart(wearerRig, seat.bone)
    : undefined;
  if (!bearingPart) {
    return motionFailure(
      "motion.dressing",
      "conflict",
      seat.bone,
      "an independent wearer contact part",
      "The overhead wear bone has no bearing contact part.",
      ["prop"],
    );
  }

  const exitActor = timeEqual(placed, release)
    ? base(performer, { filmSecond: placed })
    : base(performer, { filmSecond: release, side: "left" });
  const finalPose = timeEqual(placed, release)
    ? seat.landing
    : exitActor && seat.at({ filmSecond: release, side: "left" }, exitActor);
  if (!finalPose) {
    return motionFailure(
      "motion.dressing",
      "reference",
      seat.carrier,
      "a posed wearer at release",
      "The seated wearable frame cannot be read at release.",
      ["times", "release"],
    );
  }

  // For a neckLoop entering in one hand, let the free opposite hand assist on
  // the opposite handle (`holdLeft`/`holdRight`) if declared on the prop.
  const assistingGrips: { readonly side: AutoMovieHumanSide; readonly site: string; readonly local: Frame }[] = [];
  if (isNeckLoop && activeGrips.length === 1) {
    const otherSide: AutoMovieHumanSide = primaryGrip.side === "right"
      ? "left"
      : "right";
    const otherHandleName = otherSide === "left" ? "holdLeft" : "holdRight";
    const otherLocal = props.sites.get(prop)?.get(otherHandleName);
    const otherSocket = otherSide === "left" ? "gripLeft" : "gripRight";
    const otherBusy = custody.some((item) => item.carrier === performer && item.site === otherSocket &&
      item.interval.start < end && item.interval.end > start);
    if (otherLocal && !otherBusy && gripFrame(rigs, owner, otherSide)) {
      assistingGrips.push({
        side: otherSide,
        site: otherHandleName,
        local: otherLocal,
      });
    }
  }

  const tracks: IArmTrack[] = [];
  const allGrips = [...activeGrips, ...assistingGrips];
  const dresserRig = rigs.get(performer);
  const freeLift = activeGrips.length === 1;
  let refinedFrame: Frame | undefined;
  let activeMove = move;
  const propAt = (
    instant: Reader.IInstant,
    actor: Reader.ISubject,
  ): Frame | null => {
    const pose = instant.filmSecond < placed
      ? activeMove(instant.filmSecond)
      : seat.at(instant, actor);
    return pose ?? null;
  };

  for (const g of allGrips) {
    const isAssist = assistingGrips.includes(g);
    const entryHand = gripFrame(rigs, owner, g.side);
    let gripLocal: Frame = g.local;
    let assistApproach = isAssist && entryHand
      ? prepareRigidPath([
          { time: start, pose: entryHand },
          { time: lifted, pose: Rigid.prepareCompose(liftedPose)(gripLocal) },
        ])
      : undefined;

    const gripAt = (
      instant: Reader.IInstant,
      actor: Reader.ISubject,
    ): Frame | null => {
      if (assistApproach && instant.filmSecond < lifted) {
        return assistApproach(instant.filmSecond);
      }
      const propPose = propAt(instant, actor);
      return propPose ? Rigid.prepareCompose(propPose)(gripLocal) : null;
    };

    const gripSite = dresserRig?.sites.get(
      g.side === "left" ? "gripLeft" : "gripRight",
    );
    const toWrist = gripSite ? Rigid.prepareParent(gripSite.frame) : undefined;
    const useCarryLift = freeLift || isAssist;
    const { share } = Sampling.prepareMinimumJerk();
    const collarRamp = (t: number): number => {
      if (t <= start) return 0;
      if (t >= lifted) return 1;
      return share((t - start) / (lifted - start));
    };
    let swivelDeg = 0;
    let collarSolved: { readonly flexion: number; readonly abduction: number } | undefined;
    let liftedPoseSolved: IAutoMoviePose | undefined;
    let releasePoseSolved: IAutoMoviePose | undefined;

    if (
      dresserRig?.human &&
      dresserRig.skeleton &&
      dresserRig.resolve &&
      gripSite &&
      toWrist
    ) {
      const sampleTimes: number[] = useCarryLift
        ? [lifted, (lifted + placed) / 2, placed]
        : [start, (start + lifted) / 2, lifted, (lifted + placed) / 2, placed];
      if (!timeEqual(placed, release)) sampleTimes.push(release);
      const swivelKeys: IArmSwivelKey[] = [];
      const keyPropPoses: Frame[] = [];
      const collarScales = new Map<Reader.ISubject, number>();
      for (let i = 0; i < sampleTimes.length; ++i) {
        const t = sampleTimes[i]!;
        const isReleaseLeft = i === sampleTimes.length - 1 &&
          !timeEqual(placed, release);
        const instant: Reader.IInstant = isReleaseLeft
          ? { filmSecond: t, side: "left" }
          : { filmSecond: t };
        const actor = base(performer, instant);
        if (!actor?.bones) continue;
        const propPose = propAt(instant, actor);
        const gripGoal = gripAt(instant, actor);
        if (!gripGoal || !propPose) continue;
        const wristGoal = toWrist(gripGoal);
        collarScales.set(actor, collarRamp(t));
        keyPropPoses.push(propPose);
        swivelKeys.push({
          instant,
          owner: actor,
          wrist: () => ({ success: true, value: wristGoal }),
          contact: gripSite.frame.position,
        });
      }
      if (swivelKeys.length > 0) {
        const collarBone = `${g.side}Shoulder` as const;
        const collarJoint = dresserRig.skeleton.bones.find(
          (item) => item.bone === collarBone,
        );
        const collarRange = collarJoint?.constraint ?? Range[collarBone];
        const skeletonId = dresserRig.skeleton.id;
        const resolve = dresserRig.resolve;
        const collarExtra = collarJoint && collarRange?.flexion && collarRange.abduction
          ? {
            seed: [0, 0] as readonly number[],
            project: ([protract, lift]: readonly number[]) => [
              Math.max(collarRange.flexion!.min, Math.min(collarRange.flexion!.max, protract!)),
              Math.max(collarRange.abduction!.min, Math.min(collarRange.abduction!.max, lift!)),
            ],
            applyPose: (
              actor: Reader.ISubject,
              [protract, lift]: readonly number[],
            ) => {
              const scale = collarScales.get(actor) ?? 1;
              const f = protract! * scale;
              const a = lift! * scale;
              const pose = actor.motion?.pose ?? { skeleton: skeletonId, root: null, joints: [] };
              if (f === 0 && a === 0 && actor.bones)
                return { pose, bones: actor.bones };
              const adjusted: IAutoMoviePose = {
                ...pose,
                joints: [
                  ...pose.joints.filter((item) => item.bone !== collarBone),
                  { bone: collarBone, flexion: f, abduction: a, twist: 0 },
                ],
              };
              return { pose: adjusted, bones: resolve(adjusted) };
            },
          }
          : undefined;
        let solved = solveArmSwivelConstraint({
          rig: dresserRig,
          row,
          side: g.side,
          keys: swivelKeys,
          ...(collarExtra ? { extra: collarExtra } : {}),
        });
        // For initial-custody grips (no prior pickUp) or assisting grips, solve
        // the attachment angle over the site's declared affordance symmetry
        // coupled with swivel and shoulder girdle (matching prepareDrawAcross).
        const canRefine = !solved.success &&
          (isAssist ||
          !carried ||
          carried.paths.length === 0);
        if (canRefine) {
          const aff = props.participants?.get(prop)?.affordances?.find(
            (a) => a.id === g.site,
          );
          const sym = aff?.symmetry;
          const idHandle: Frame = {
            position: { x: 0, y: 0, z: 0 },
            rotation: Q.identity(),
          };
          const baseWrap = sym === "none"
            ? handleWraps(g.side, idHandle)[0]!.rotation
            : undefined;
          const spinY = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
          const rollX = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
          const localAt = (deg: number): Frame => {
            if (sym === "none" && baseWrap) {
              return {
                position: g.local.position,
                rotation: Q.multiply(
                  g.local.rotation,
                  Q.multiply(spinY(deg), baseWrap),
                ),
              };
            }
            return {
              position: g.local.position,
              rotation: Q.multiply(g.local.rotation, rollX(deg)),
            };
          };
          if (sym === "none" || sym === "round" || sym === "half") {
            const seeds = sym === "half" ? [180] : [0, 90, -90, 180];
            const hasCollar = collarExtra !== undefined;
            const alphaIdx = hasCollar ? 2 : 0;
            for (const alphaSeed of seeds) {
              const refinedKeys: IArmSwivelKey[] = swivelKeys.map((k, idx) => ({
                ...k,
                wrist: (ext?: readonly number[]) => {
                  const deg = sym === "half"
                    ? alphaSeed
                    : (ext?.[alphaIdx] ?? alphaSeed);
                  return {
                    success: true,
                    value: toWrist(
                      Rigid.prepareCompose(keyPropPoses[idx]!)(localAt(deg)),
                    ),
                  };
                },
              }));
              const refinedExtra = sym === "half"
                ? collarExtra
                : {
                  seed: hasCollar ? [0, 0, alphaSeed] : [alphaSeed],
                  project: (vals: readonly number[]) => {
                    const deg = Math.max(-360, Math.min(360, vals[alphaIdx]!));
                    return hasCollar ? [...collarExtra.project(vals.slice(0, 2)), deg] : [deg];
                  },
                  applyPose: (
                    actor: Reader.ISubject,
                    vals: readonly number[],
                  ) =>
                    hasCollar
                      ? collarExtra.applyPose(actor, vals.slice(0, 2))
                      : {
                        pose: actor.motion?.pose ?? { skeleton: skeletonId, root: null, joints: [] },
                        bones: actor.bones!,
                      },
                };
              const trial = solveArmSwivelConstraint({
                rig: dresserRig,
                row,
                side: g.side,
                keys: refinedKeys,
                ...(refinedExtra ? { extra: refinedExtra } : {}),
              });
              if (trial.success) {
                const chosenDeg = sym === "half"
                  ? alphaSeed
                  : trial.value.extra[alphaIdx]!;
                gripLocal = localAt(chosenDeg);
                if (isAssist && entryHand) {
                  assistApproach = prepareRigidPath([
                    { time: start, pose: entryHand },
                    { time: lifted, pose: Rigid.prepareCompose(liftedPose)(gripLocal) },
                  ]);
                } else if (
                  !isAssist &&
                  g === primaryGrip &&
                  (!carried ||
                  carried.paths.length === 0)
                ) {
                  refinedFrame = Rigid.inverse(gripLocal);
                  if (carried && carried.grips[0]) {
                    carried.grips[0] =
                      { ...carried.grips[0], local: gripLocal };
                  }
                  const refinedEntry = Rigid.prepareCompose(primaryHand)(
                    refinedFrame,
                  );
                  const nextMove = prepareRigidPath([
                    { time: start, pose: refinedEntry },
                    { time: lifted, pose: liftedPose },
                    { time: placed, pose: seat.landing },
                  ]);
                  if (nextMove) activeMove = nextMove;
                }
                solved = {
                  success: true,
                  value: {
                    ...trial.value,
                    extra: hasCollar ? trial.value.extra.slice(0, 2) : [],
                  },
                };
                break;
              }
            }
          }
        }
        if (solved.success) {
          swivelDeg = solved.value.swivelDegrees;
          if (solved.value.extra.length === 2 &&
              (solved.value.extra[0] !== 0 || solved.value.extra[1] !== 0)) {
            collarSolved =
              { flexion: solved.value.extra[0]!, abduction: solved.value.extra[1]! };
          }
          liftedPoseSolved =
            useCarryLift ? solved.value.keyPoses[0]?.pose : undefined;
          releasePoseSolved = solved.value.keyPoses.at(-1)?.pose;
        }
      }
    }

    const bend = toWrist
      ? (_instant: Reader.IInstant, actor: Reader.ISubject, frame: Frame) =>
          rotateSwivelPole(actor, g.side, toWrist(frame).position, swivelDeg)
      : undefined;
    const collarAt = collarSolved
      ? (instant: Reader.IInstant) => {
          const s = collarRamp(instant.filmSecond);
          return s === 0
            ? undefined
            : {
                flexion: collarSolved.flexion * s,
                abduction: collarSolved.abduction * s,
              };
        }
      : undefined;
    const entryBasePose: IAutoMoviePose | undefined = dresserRig?.skeleton
      ? (owner.motion?.pose ?? { skeleton: dresserRig.skeleton.id, root: null, joints: [] })
      : undefined;

    tracks.push({
      performer,
      action,
      side: g.side,
      start,
      end: release,
      ...(collarAt ? { collar: collarAt } : {}),
      ...(bend ? { bend } : {}),
      ...(useCarryLift && entryBasePose && liftedPoseSolved && lifted > start
        ? { carry: { start, end: lifted, opening: entryBasePose, closure: liftedPoseSolved, collar: !!collarSolved } }
        : {}),
      at: gripAt,
    });

    if (end > release) {
      const from = Rigid.prepareCompose(finalPose)(gripLocal);
      const returnActor = base(performer, { filmSecond: end, side: "left" });
      const restHand = returnActor
        ? gripFrame(rigs, returnActor, g.side)
        : undefined;
      if (restHand) {
        const withdraw = prepareRigidPath([
          { time: release, pose: from },
          { time: end, pose: restHand },
        ]);
        const restPose: IAutoMoviePose | undefined = dresserRig?.skeleton && returnActor
          ? (returnActor.motion?.pose ?? { skeleton: dresserRig.skeleton.id, root: null, joints: [] })
          : undefined;
        if (withdraw) {
          tracks.push({
            performer,
            action,
            side: g.side,
            start: release,
            end,
            ...(bend ? { bend } : {}),
            ...(releasePoseSolved && restPose
              ? { carry: { start: release, end, opening: releasePoseSolved, closure: restPose, collar: !!collarSolved } }
              : {}),
            at: (instant) => withdraw(instant.filmSecond),
          });
        }
      }
    }
  }

  const goals = prepareGripGoals(tracks, rigs);
  if (!goals.success) return goals;
  const arms: IGoalTrack[] = goals.value.map((goal): IGoalTrack =>
    goal.start !== start
      ? goal
      : {
          ...goal,
          held: prop,
          at(instant, actor) {
            const result = goal.at(instant, actor);
            return result.success && !result.value
              ? motionFailure(
                  "motion.dressing",
                  "reference",
                  seat.carrier,
                  "a posed wearer throughout the overhead placement",
                  "The overhead attachment lost its carrier.",
                )
              : result;
          },
        },
  );

  const region = isNeckLoop ? "nape" as const : "crown" as const;
  return {
    success: true,
    value: {
      previous,
      ...(refinedFrame ? { refinedFrame } : {}),
      arms,
      worn: {
        prop,
        carrier: seat.carrier,
        site: seat.bone,
        bone: seat.bone,
        moving: false,
        frame: seat.frame,
        interval: { start: release, end: terminal },
      },
      bearing: {
        performer: seat.carrier,
        action,
        counterpart: prop,
        part: bearingPart,
        region,
        start: placed,
        end: terminal,
        kind: "bear",
        load: 0,
        support: { kind: "prop", subject: prop, point: wearSite },
      },
    },
  };
}

type OverHeadPart = Extract<IHumanAction.Part, { type: "reachOverHead" }>;

function timeEqual(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-12;
}
