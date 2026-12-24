import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryChainFitOperations as Fit,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieSolverTermination,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieSolverWitness,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { digitChains } from "../human-hand/digitChains";
import { motionFailure } from "../motion/motionFailure";
import type { IBodyGeometry } from "../performance/IBodyGeometry";
import type { IArmSwivelConstraintProps } from "./IArmSwivelConstraintProps";
import type { IArmSwivelConstraintResult } from "./IArmSwivelConstraintResult";
import { prepareArmRomInequalities } from "./prepareArmRomInequalities";
import { rotateSwivelPole } from "./rotateSwivelPole";

/**
 * One elbow swivel for every key of an arm.
 *
 * The admitted swivels of each key are exact arcs about the
 * shoulder-to-wrist chord (Tolani, Goswami and Badler 2000, Graphical Models
 * 62:353, sections 3.2.3 and 3.2.4; Shimizu et al. 2008, IEEE T-RO 24:1131).
 * Their intersection holds the swivels common to all keys, and an empty one
 * proves that no swivel fits. Collisions have no closed arc, so the common
 * arcs are sampled outward from the pole.
 *
 * Extra coordinates move the shoulder or the wrist. They descend together with
 * the swivel, whose exact arcs settle it wherever a descent ends, and the result
 * draws back toward its seed as far as every key allows. Where the seed's own
 * descent ends outside, the ends of each coordinate's travel start others, and
 * the least departure from the seed wins.
 */
export function solveArmSwivelConstraint(
  props: IArmSwivelConstraintProps,
): IAutoMovieResult<IArmSwivelConstraintResult, IAutoMovieCompilerFinding, null> {
  const { rig, row, side, keys, explicitPole, poleAnchor, extra } = props;
  const { performer, action } = row;
  const limb = `${side}Arm` as const;
  const upper: Bone = `${side}UpperArm`;
  const lower: Bone = `${side}LowerArm`;
  const hand: Bone = `${side}Hand`;
  const fit = prepareLimbFit(rig, limb);
  if (!fit || !rig.skeleton || !rig.resolve || !keys.length) {
    return motionFailure(
      "motion.reach",
      "reference",
      side,
      "an articulated arm and at least one decisive key",
      "The arm swivel constraint lacks a measured rig or decisive key.",
      [action, side],
      { termination: "missingEvidence", witness: { task: `armSwivel:${side}` } },
    );
  }

  const skeletonId = rig.skeleton.id;
  const rawGeometry = props.checkSelfCollision === false
    ? undefined
    : (rig.geometry ?? rig.segments ?? rig.profile);
  const armBones = makeArmBones(side);
  const excludedTargets: string[] = [];
  if (props.contactBone) excludedTargets.push(props.contactBone);
  if (props.contactBones) {
    for (const bone of props.contactBones) {
      if (!excludedTargets.includes(bone)) excludedTargets.push(bone);
    }
  }
  const geometry: IBodyGeometry | undefined = rawGeometry && excludedTargets.length > 0
    ? {
      ...rawGeometry,
      collisionExclusions: [
        ...(rawGeometry.collisionExclusions ?? []),
        ...excludedTargets.flatMap((targetBone) => [
          { a: hand, b: targetBone, reason: "authored self-body contact" },
          ...Object.values(digitChains(side)).flat().map((b) => ({
            a: b, b: targetBone, reason: "authored self-body contact",
          })),
        ]),
      ],
    }
    : rawGeometry;
  const selfPairs = geometry
    ? preparePairs(geometry, null, armBones, true)
    : undefined;
  const slots = geometry
    ? geometry.segments.filter((s) => s.shapes.length).map(({ bone }) => ({
        bone,
        index: Index[bone as Bone],
      }))
    : [];
  const armGeometry: IBodyGeometry | undefined = geometry
    ? {
        ...geometry,
        segments: geometry.segments.filter((s) => armBones.has(s.bone)),
      }
    : undefined;
  const counterpartPairs = keys.map((key) =>
    key.counterpart && armGeometry
      ? preparePairs(armGeometry, key.counterpart.geometry)
      : undefined,
  );
  const clearanceLimit = Film.FILM_SELF - Film.FILM_REFINEMENT;

  // Measure limb lever once from the first posed key for consistent metre scaling.
  let lever = 0.6;
  let upperLen = 0.3;
  let lowerLen = 0.3;
  for (const key of keys) {
    const sh = key.owner.bones?.[Index[upper]];
    const el = key.owner.bones?.[Index[lower]];
    const wr = key.owner.bones?.[Index[hand]];
    if (sh && el && wr) {
      upperLen = V.distance(sh.worldPosition, el.worldPosition);
      lowerLen = V.distance(el.worldPosition, wr.worldPosition);
      if (upperLen + lowerLen > 0) lever = upperLen + lowerLen;
      break;
    }
  }

  const romInequalities = extra
    ? prepareArmRomInequalities(rig.skeleton, side, lever)
    : undefined;

  // Validate wrists and poles once when extra is absent; re-evaluate wrists when extra moves them.
  const fixedWrists: { readonly position: Frame["position"]; readonly rotation?: Frame["rotation"] }[] = [];
  if (!extra) {
    for (const key of keys) {
      const w = key.wrist([]);
      if (!w.success) return w;
      fixedWrists.push(w.value);
    }
  }
  const fixedExplicitPoles: (Frame["position"] | undefined)[] = [];
  if (explicitPole) {
    for (const key of keys) {
      const p = explicitPole(key.instant, key.owner);
      if (!p.success) return p;
      fixedExplicitPoles.push(p.value);
    }
  }
  const fixedPoleAnchors: (Frame["position"] | undefined)[] = [];
  if (poleAnchor) {
    for (const key of keys) {
      const p = poleAnchor(key.instant, key.owner);
      if (!p.success) return p;
      fixedPoleAnchors.push(p.value);
    }
  }

  function evaluateAll(
    swivelDeg: number,
    extraVals: readonly number[],
  ): IEvalSummary | IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> {
    const evals: IKeyEval[] = [];
    let allAdmitted = true;
    let totalViolation = 0;
    let worstKeyIndex = 0;
    let worstScore = -1;
    let worstCause: IEvalSummary["worstCause"] = "reach";
    let worstLabel = `${side}Arm`;
    let worstMeasured = 0;
    let worstBound = 0;
    let worstUnit = "m";

    for (let k = 0; k < keys.length; ++k) {
      const key = keys[k]!;
      const wristResult = extra
        ? key.wrist(extraVals)
        : { success: true as const, value: fixedWrists[k]! };
      if (!wristResult.success) return wristResult;
      const wrist = wristResult.value;

      const applied = extra
        ? extra.applyPose(key.owner, extraVals)
        : (key.base ?? {
          pose: key.owner.motion?.pose ?? { skeleton: skeletonId, root: null, joints: [] },
          bones: key.owner.bones!,
        });
      if (!applied.bones) {
        return motionFailure(
          "motion.reach",
          "reference",
          performer,
          "a posed arm at every decisive key",
          "The performer lacks resolved bones for the arm swivel solve.",
          [action, side],
          {
            termination: "missingEvidence",
            witness: {
              filmSecond: key.instant.filmSecond,
              task: `armSwivel:${side}`,
            },
          },
        );
      }
      const ownerForPole = extra
        ? { root: key.owner.root, bones: applied.bones }
        : key.owner;
      const bend = fixedExplicitPoles[k]
        ?? rotateSwivelPole(ownerForPole, side, wrist.position, swivelDeg, fixedPoleAnchors[k]);
      if (!bend) {
        return motionFailure(
          "motion.reach",
          "reference",
          side,
          "a measurable elbow bend plane",
          "The arm has no resolved elbow or shoulder for swivel placement.",
          [action, side],
          {
            termination: "missingEvidence",
            witness: {
              filmSecond: key.instant.filmSecond,
              task: `armSwivel:${side}`,
            },
          },
        );
      }

      const fitted = fit!(
        key.owner.root,
        applied.pose,
        applied.bones,
        {
          point: wrist.position,
          rotation: wrist.rotation,
          bend,
          reach: "exact",
          contact: key.contact,
          limits: key.limits,
        },
        action,
      );

      let positionMiss = 0;
      let rotationMissRad = 0;
      let romExcessDeg = 0;
      let poleDriftDeg = 0;
      const romSignedAxes: number[] = [];
      let ownSwivel = 0;
      let worstRomJoint = `${side}Arm`;
      let selfDepth = 0;
      let selfWhere = "";
      let counterpartDepth = 0;
      let counterpartWhere = "";
      let keyAdmitted = false;

      const payload = fitted.success ? fitted.value : fitted.value;
      if (payload) {
        const obs = payload.observation;
        positionMiss = obs.positionErrorMetres;
        ownSwivel = obs.swivel;
        if (fixedPoleAnchors[k] !== undefined) {
          poleDriftDeg = Math.abs(obs.swivel);
        }
        const handBone = payload.bones[Index[hand]];
        if (wrist.rotation !== undefined && handBone) {
          const actualRot = Q.multiply(
            key.owner.root.rotation,
            handBone.worldRotation,
          );
          rotationMissRad = Q.angle(actualRot, wrist.rotation);
        }
        for (const lim of obs.limits) {
          if (lim.excessDegrees > romExcessDeg) {
            romExcessDeg = lim.excessDegrees;
            worstRomJoint = `${lim.joint}.${lim.axis}`;
          }
        }
        romInequalities?.append(payload.pose, payload.bones, romSignedAxes);
        let frames: Map<string, Frame> | undefined;
        if (selfPairs || counterpartPairs[k]) {
          frames = new Map<string, Frame>();
          for (const { bone, index } of slots) {
            const b = payload.bones[index];
            if (b) frames.set(bone, Rigid.bone(b));
          }
        }
        if (selfPairs && frames) {
          const hit = selfPairs(frames, frames);
          if (hit) {
            selfDepth = hit.depth;
            selfWhere = hit.where;
          }
        }
        const cp = counterpartPairs[k];
        if (cp && frames && key.counterpart) {
          const worldFrames = new Map<string, Frame>();
          const toWorld = Rigid.prepareCompose(key.owner.root);
          for (const [bone, localFrame] of frames) {
            if (armBones.has(bone)) worldFrames.set(bone, toWorld(localFrame));
          }
          const hit = cp(worldFrames, key.counterpart.frames);
          if (hit) {
            counterpartDepth = hit.depth;
            counterpartWhere = hit.where;
          }
        }
        keyAdmitted = fitted.success
          && romExcessDeg <= Rom.ROM_TOLERANCE
          && poleDriftDeg <= Film.FILM_REFINEMENT_ANGLE
          && selfDepth <= clearanceLimit
          && counterpartDepth <= clearanceLimit;
      } else {
        positionMiss = lever;
        romInequalities?.appendPenalty(romSignedAxes);
      }

      const posViol = Math.max(0, positionMiss - Film.FILM_REFINEMENT);
      const rotViol = Math.max(0, rotationMissRad - Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD) *
        lever;
      const romViol = Math.max(0, romExcessDeg - Rom.ROM_TOLERANCE) * Q.DEG2RAD * lever
        + Math.max(0, poleDriftDeg - Film.FILM_REFINEMENT_ANGLE) * Q.DEG2RAD * lever;
      const selfViol = Math.max(0, selfDepth - clearanceLimit);
      const cpViol = Math.max(0, counterpartDepth - clearanceLimit);
      const keyViol = posViol + rotViol + romViol + selfViol + cpViol;
      totalViolation += keyViol;

      if (!keyAdmitted) {
        allAdmitted = false;
        const candidates: [number, IEvalSummary["worstCause"], string, number, number, string][] = [
          [
            posViol,
            "reach",
            `${side}Arm`,
            positionMiss,
            Film.FILM_REFINEMENT,
            "m",
          ],
          [
            rotViol,
            "rotation",
            `${side}Hand`,
            rotationMissRad,
            Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD,
            "rad",
          ],
          [
            romViol,
            "rom",
            worstRomJoint,
            romExcessDeg,
            Rom.ROM_TOLERANCE,
            "deg",
          ],
          [
            selfViol,
            "selfCollision",
            selfWhere || `${side}Arm`,
            selfDepth,
            clearanceLimit,
            "m",
          ],
          [
            cpViol,
            "partnerCollision",
            counterpartWhere || `${side}Arm`,
            counterpartDepth,
            clearanceLimit,
            "m",
          ],
        ];
        for (const [score, cause, label, measured, bound, unit] of candidates) {
          if (score > worstScore) {
            worstScore = score;
            worstKeyIndex = k;
            worstCause = cause;
            worstLabel = label;
            worstMeasured = measured;
            worstBound = bound;
            worstUnit = unit;
          }
        }
      }

      evals.push({
        admitted: keyAdmitted,
        positionMiss,
        rotationMissRad,
        romExcessDeg,
        romSignedAxes,
        ownSwivel,
        key: payload?.key ?? null,
        worstRomJoint,
        selfDepth,
        selfWhere,
        counterpartDepth,
        counterpartWhere,
        ...(payload ? { fitted: { pose: payload.pose, bones: payload.bones } } : {}),
      });
    }

    return {
      allAdmitted,
      totalViolation,
      keys: evals,
      worstKeyIndex,
      worstCause,
      worstLabel,
      worstMeasured,
      worstBound,
      worstUnit,
    };
  }

  const seedExtra = extra ? extra.project([...extra.seed]) : [];
  type Failure = IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding>;
  interface ISolved {
    readonly swivel: number;
    readonly extra: readonly number[];
    readonly summary: IEvalSummary;
  }

  /** The best common swivel at fixed extra coordinates. */
  function solveAt(extraVals: readonly number[]): ISolved | Failure {
    const summary = evaluateAll(0, extraVals);
    if ("success" in summary) return summary;
    let best: ISolved = { swivel: 0, extra: extraVals, summary };
    const parted = keys.length > 1 &&
      summary.keys.some((key) => key.ownSwivel !== summary.keys[0]!.ownSwivel);
    if (explicitPole || (summary.allAdmitted && !parted)) return best;
    const read = summary.keys.flatMap(({ key }) =>
      key ? [fit!.swivels(key)] : [],
    );
    const common = Fit.intersectArmSwivelArcs(read);
    const turns: number[] = [];
    const inside = 2 * Rom.ROM_TOLERANCE;
    if (common.type === "feasible" || common.type === "undecided") {
      for (const { from, to, middle } of common.arcs) {
        const step = Math.min(inside, (to - from) / 2);
        turns.push(from + step, to - step, middle);
        for (
          let at = Math.ceil((from + step) / SAMPLE_DEGREES) *
          SAMPLE_DEGREES;
          at < to - step;
          at += SAMPLE_DEGREES
        )
          turns.push(at);
      }
    } else if (common.type === "empty") {
      for (const arcs of read)
        if (arcs.type === "empty") turns.push(arcs.witness.swivel);
    }
    const ordered = turns.map(MathOps.shortestDegrees).sort(
      (x, y) => Math.abs(x) - Math.abs(y) || y - x,
    );
    // Without a common swivel the keys may still each hold their own.
    if (summary.allAdmitted && !ordered.length) return best;
    let prior = 0;
    for (const swivel of ordered) {
      if (swivel === 0 || swivel === prior) continue;
      prior = swivel;
      const trial = evaluateAll(swivel, extraVals);
      if ("success" in trial) return trial;
      if (trial.allAdmitted)
        return { swivel, extra: extraVals, summary: trial };
      if (trial.totalViolation < best.summary.totalViolation)
        best = { swivel, extra: extraVals, summary: trial };
    }
    return best;
  }

  const initial = solveAt(seedExtra);
  if ("success" in initial) return initial;

  function result(
    solved: ISolved,
    iterations: number,
  ): IAutoMovieResult.ISuccess<IArmSwivelConstraintResult, IAutoMovieCompilerFinding> {
    return {
      success: true,
      value: {
        swivelDegrees: solved.swivel,
        extra: solved.extra,
        keyPoses: solved.summary.keys.map((k) => k.fitted!),
        poleAt: (owner, wristPosition) =>
          rotateSwivelPole(
            owner,
            side,
            wristPosition,
            solved.swivel,
            fixedPoleAnchors[0],
          ),
        lmIterations: iterations,
      },
    };
  }
  /** Draw a collision-free swivel back toward the pole, as far as the obstacle allows. */
  function settle(solved: ISolved): ISolved | Failure {
    let high = solved;
    if (solved.swivel === 0 || solved.extra.length) return high;
    let low = 0;
    for (let step = 0; step < 8; ++step) {
      const swivel = (low + high.swivel) / 2;
      const summary = evaluateAll(swivel, solved.extra);
      if ("success" in summary) return summary;
      if (summary.allAdmitted) high = { ...high, swivel, summary };
      else low = swivel;
    }
    return high;
  }
  if (initial.summary.allAdmitted) {
    const settled = settle(initial);
    return "success" in settled ? settled : result(settled, 0);
  }

  // Proven triangle-inequality infeasibility when no extra DOFs can move the shoulder.
  if (!extra) {
    for (let k = 0; k < keys.length; ++k) {
      const key = keys[k]!;
      const sh = key.owner.bones?.[Index[upper]];
      if (!sh) continue;
      const shWorld = Rigid.preparePoint(key.owner.root)(sh.worldPosition);
      const dist = V.distance(shWorld, fixedWrists[k]!.position);
      const maxReach = upperLen + lowerLen;
      if (dist > maxReach + Film.FILM_REFINEMENT) {
        return motionFailure(
          "motion.reach",
          "reach",
          dist,
          `a wrist target within ${maxReach.toFixed(4)} metres of the shoulder`,
          "The wrist target exceeds the extended arm length.",
          [action, side, "target"],
          {
            termination: "infeasible",
            witness: {
              filmSecond: key.instant.filmSecond,
              task: `armSwivel:${side}:reach`,
              positionMetres: dist - maxReach,
              measured: dist,
              bound: maxReach,
              unit: "m",
              signedSlack: maxReach - dist,
              iterations: 0,
            },
          },
        );
      }
    }
  }

  let best = initial;
  let totalIterations = 0;
  let lastTermination: AutoMovieSolverTermination = "infeasible";
  let lastGainRatio: number | null = null;
  if (extra) {
    let fatal: Failure | undefined;
    const known: { readonly at: readonly number[]; readonly solved: ISolved }[] = [
      { at: seedExtra, solved: initial },
    ];
    const readAt = (at: readonly number[]): ISolved => {
      const found = known.find((row) =>
        row.at.every((value, i) => value === at[i]),
      );
      if (found) return found.solved;
      const solved = solveAt([...at]);
      if ("success" in solved) {
        fatal ??= solved;
        return initial;
      }
      known.push({ at: [...at], solved });
      if (
        solved.summary.totalViolation < best.summary.totalViolation ||
        (solved.summary.allAdmitted &&
        !best.summary.allAdmitted)
      )
        best = solved;
      return solved;
    };
    const scale = extra.scale ?? lever * Q.DEG2RAD;
    const turns = explicitPole ? 0 : 1;
    const descend = K.prepareDescendDigitTasks(seedExtra.length + turns, (at) =>
      [...at.slice(0, turns), ...extra.project(at.slice(turns))]);
    const candidates: ISolved[] = [];
    const departure = (solved: ISolved): number => Math.abs(solved.swivel) * Q.DEG2RAD * lever +
      solved.extra.reduce((sum, value, i) => sum + Math.abs(value - seedExtra[i]!) * scale, 0);
    const descendFrom = (start: readonly number[]): void => {
      let admitted = false;
      const run = descend({
        start: [...[readAt(start).swivel].slice(0, turns), ...start],
        maxIterations: 32,
        secondaryAfterPrimary: true,
        relativeStepSize: 1e-5,
        stopAtTolerance: true,
        skipFinalJacobian: true,
        admitted: () => admitted,
        tolerance: () => 1e-6,
        read(at) {
          const read = evaluateAll(turns ? at[0]! : 0, at.slice(turns));
          if ("success" in read) fatal ??= read;
          const summary = "success" in read ? initial.summary : read;
          admitted = summary.allAdmitted;
          return {
            primary: summary.keys.flatMap((item) => [
              Math.max(0, item.positionMiss - Film.FILM_REFINEMENT * 0.5),
              Math.max(0, item.rotationMissRad - Film.FILM_REFINEMENT_ANGLE * 0.5 * Q.DEG2RAD) * lever,
              Math.max(0, item.romExcessDeg - Rom.ROM_TOLERANCE * 0.5) * Q.DEG2RAD * lever,
              Math.max(0, item.selfDepth - clearanceLimit * 0.95),
              Math.max(0, item.counterpartDepth - clearanceLimit * 0.95),
            ]),
            secondary: at.map((value, i) =>
              i < turns
                ? value * Q.DEG2RAD * lever
                : (value - seedExtra[i - turns]!) * scale,
            ),
            inequalities: summary.keys.flatMap((item, k) => [
              ...item.romSignedAxes,
              ...(selfPairs ? [item.selfDepth - clearanceLimit] : []),
              ...(counterpartPairs[k] ? [item.counterpartDepth - clearanceLimit] : []),
            ]),
          };
        },
      });
      totalIterations += run.metrics.iterations;
      lastTermination = mapTermination(run.termination);
      lastGainRatio = run.metrics.finalGainRatio;
      const ended = readAt(run.values.slice(turns));
      if (ended.summary.allAdmitted) candidates.push(ended);
    };
    descendFrom(seedExtra);
    if (fatal) return fatal;
    if (!best.summary.allAdmitted) {
      // One coordinate at a time to the ends and the middles of its travel,
      // then descend from the two best of those places.
      const low = extra.project(seedExtra.map(() => -1e6)), high = extra.project(seedExtra.map(() => 1e6));
      const places: { readonly at: number[]; readonly violation: number }[] = [];
      for (let i = 0; i < seedExtra.length; ++i)
        for (const end of [low[i]!, high[i]!]) {
          if (end === seedExtra[i]) continue;
          const count = Math.min(
            4,
            Math.max(2, Math.ceil(Math.abs(end - seedExtra[i]!) / 45)),
          );
          for (let step = 1; step <= count; ++step) {
            const at = seedExtra.map((value, j) =>
              j === i ? value + (end - value) * step / count : value,
            );
            places.push({ at, violation: readAt(at).summary.totalViolation });
          }
        }
      if (fatal) return fatal;
      for (
        const { at } of
        places.sort((x, y) => x.violation - y.violation).slice(0, 2)
      ) {
        descendFrom(at);
        if (fatal) return fatal;
      }
      for (const { solved } of known)
        if (solved.summary.allAdmitted) candidates.push(solved);
    }
    if (candidates.length)
      best = candidates.reduce((x, y) => departure(y) < departure(x) ? y : x);
    // The least departure from the seed on the way back to it.
    if (best.summary.allAdmitted) {
      let low = 0, high = 1;
      const far = best.extra;
      for (let step = 0; step < 6; ++step) {
        const share = (low + high) / 2;
        const solved = solveAt(
          extra.project(
            seedExtra.map((value, i) => value + (far[i]! - value) * share),
          ),
        );
        if ("success" in solved) return solved;
        if (solved.summary.allAdmitted) {
          best = solved;
          high = share;
        } else low = share;
      }
      return result(best, totalIterations);
    }
  }

  const bestSummary = best.summary;
  const worstKey = keys[bestSummary.worstKeyIndex]!;
  const witness: IAutoMovieSolverWitness = {
    filmSecond: worstKey.instant.filmSecond,
    task: `armSwivel:${side}:${bestSummary.worstCause}:${bestSummary.worstLabel}`,
    ...(bestSummary.worstCause === "rom" ? { romExcessDegrees: bestSummary.worstMeasured } : {}),
    ...(bestSummary.worstCause === "reach" ? { positionMetres: bestSummary.worstMeasured } : {}),
    ...(bestSummary.worstCause === "rotation" ? { orientationRadians: bestSummary.worstMeasured } : {}),
    measured: bestSummary.worstMeasured,
    bound: bestSummary.worstBound,
    unit: bestSummary.worstUnit,
    signedSlack: bestSummary.worstBound - bestSummary.worstMeasured,
    iterations: totalIterations,
    gainRatio: lastGainRatio,
  };
  return motionFailure(
    "motion.reach",
    bestSummary.worstCause === "rom" ? "range" : "reach",
    bestSummary.worstMeasured,
    `an admissible arm swivel within ${bestSummary.worstBound} ${bestSummary.worstUnit}`,
    `No swivel satisfies ${bestSummary.worstCause} on ${bestSummary.worstLabel} (measured ${bestSummary.worstMeasured.toFixed(4)} ${bestSummary.worstUnit}, bound ${bestSummary.worstBound.toFixed(4)} ${bestSummary.worstUnit}).`,
    [action, side],
    { termination: lastTermination, witness },
  );
}

/** Descartes' redundancy sampling of a free turn, degrees. */
const SAMPLE_DEGREES = 15;

interface IKeyEval {
  readonly admitted: boolean;
  readonly positionMiss: number;
  readonly rotationMissRad: number;
  readonly romExcessDeg: number;
  /** Every joint axis against its ends, which a descent keeps. */
  readonly romSignedAxes: readonly number[];
  /** The turn the fit took from the common pole to keep this key's joints in range. */
  readonly ownSwivel: number;
  readonly key: Fit.IArmSwivelKey | null;
  readonly worstRomJoint: string;
  readonly selfDepth: number;
  readonly selfWhere: string;
  readonly counterpartDepth: number;
  readonly counterpartWhere: string;
  readonly fitted?: { readonly pose: IAutoMoviePose; readonly bones: IAutoMovieResolvedBones };
}

interface IEvalSummary {
  readonly allAdmitted: boolean;
  readonly totalViolation: number;
  readonly keys: readonly IKeyEval[];
  readonly worstKeyIndex: number;
  readonly worstCause: "reach" | "rotation" | "rom" | "selfCollision" | "partnerCollision";
  readonly worstLabel: string;
  readonly worstMeasured: number;
  readonly worstBound: number;
  readonly worstUnit: string;
}

function mapTermination(
  termination: K.DigitTaskDescentTermination,
): AutoMovieSolverTermination {
  if (termination === "nonfinite") return "nonfinite";
  if (termination === "singular") return "singular";
  if (termination === "maxIterations") return "exhausted";
  return "stalled";
}

function makeArmBones(side: "left" | "right"): Set<string> {
  const bones = new Set<string>([
    `${side}UpperArm`,
    `${side}LowerArm`,
    `${side}Hand`,
  ]);
  const chains = digitChains(side);
  for (const chain of Object.values(chains)) {
    for (const bone of chain) bones.add(bone);
  }
  return bones;
}
