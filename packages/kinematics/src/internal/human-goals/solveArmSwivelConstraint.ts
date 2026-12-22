import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  AutoMovieSolverTermination,
  IAutoMovieCompilerFinding,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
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

const CIRCLE_PROBE_DEGREES: readonly number[] = [
  30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180,
];

interface IKeyEval {
  readonly admitted: boolean;
  readonly positionMiss: number;
  readonly rotationMissRad: number;
  readonly romExcessDeg: number;
  readonly romSignedAxes: readonly number[];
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
  const bones = new Set<string>([`${side}UpperArm`, `${side}LowerArm`, `${side}Hand`]);
  const chains = digitChains(side);
  for (const chain of Object.values(chains)) {
    for (const bone of chain) bones.add(bone);
  }
  return bones;
}

/**
 * Unified elbow-pole & contact-end swivel constraint law (ozz-animation@744eb9d
 * `ik_two_bone_job.cc:231-279`, Tolani/Goswami/Badler 2000, Ceres projected LM).
 *
 * Parameterizes the true 1D swivel circle about the shoulder-to-wrist chord
 * anchored at `enteredLimbPole` (phi = 0), runs a zero-Jacobian Stage A fast
 * path, and solves coupled `(phi, extra)` inequalities via projected LM when
 * ROM, self-collision, or counterpart clearance is violated.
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
  const selfPairs = geometry ? preparePairs(geometry, null, armBones, true) : undefined;
  const slots = geometry
    ? geometry.segments.filter((s) => s.shapes.length).map(({ bone }) => ({ bone, index: Index[bone as Bone] }))
    : [];
  const armGeometry: IBodyGeometry | undefined = geometry
    ? { ...geometry, segments: geometry.segments.filter((s) => armBones.has(s.bone)) }
    : undefined;
  const counterpartPairs = keys.map((key) =>
    key.counterpart && armGeometry ? preparePairs(armGeometry, key.counterpart.geometry) : undefined,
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
  const romInequalities = prepareArmRomInequalities(rig.skeleton, side, lever);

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

  function evaluateAll(swivelDeg: number, extraVals: readonly number[]): IEvalSummary | IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> {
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
      const wristResult = extra ? key.wrist(extraVals) : { success: true as const, value: fixedWrists[k]! };
      if (!wristResult.success) return wristResult;
      const wrist = wristResult.value;

      const applied = extra
        ? extra.applyPose(key.owner, extraVals)
        : key.base ?? {
          pose: key.owner.motion?.pose ?? { skeleton: skeletonId, root: null, joints: [] },
          bones: key.owner.bones!,
        };
      if (!applied.bones) {
        return motionFailure(
          "motion.reach",
          "reference",
          performer,
          "a posed arm at every decisive key",
          "The performer lacks resolved bones for the arm swivel solve.",
          [action, side],
          { termination: "missingEvidence", witness: { filmSecond: key.instant.filmSecond, task: `armSwivel:${side}` } },
        );
      }
      const ownerForPole = extra ? { root: key.owner.root, bones: applied.bones } : key.owner;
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
          { termination: "missingEvidence", witness: { filmSecond: key.instant.filmSecond, task: `armSwivel:${side}` } },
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
        if (fixedPoleAnchors[k] !== undefined) {
          poleDriftDeg = Math.abs(obs.swivel);
        }
        const handBone = payload.bones[Index[hand]];
        if (wrist.rotation !== undefined && handBone) {
          const actualRot = Q.multiply(key.owner.root.rotation, handBone.worldRotation);
          rotationMissRad = Q.angle(actualRot, wrist.rotation);
        }
        for (const lim of obs.limits) {
          if (lim.excessDegrees > romExcessDeg) {
            romExcessDeg = lim.excessDegrees;
            worstRomJoint = `${lim.joint}.${lim.axis}`;
          }
        }
        romInequalities.append(payload.pose, payload.bones, romSignedAxes);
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
        romInequalities.appendPenalty(romSignedAxes);
      }

      const posViol = Math.max(0, positionMiss - Film.FILM_REFINEMENT);
      const rotViol = Math.max(0, rotationMissRad - Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD) * lever;
      const romViol = Math.max(0, romExcessDeg - Rom.ROM_TOLERANCE) * Q.DEG2RAD * lever
        + Math.max(0, poleDriftDeg - Film.FILM_REFINEMENT_ANGLE) * Q.DEG2RAD * lever;
      const selfViol = Math.max(0, selfDepth - clearanceLimit);
      const cpViol = Math.max(0, counterpartDepth - clearanceLimit);
      const keyViol = posViol + rotViol + romViol + selfViol + cpViol;
      totalViolation += keyViol;

      if (!keyAdmitted) {
        allAdmitted = false;
        const candidates: [number, IEvalSummary["worstCause"], string, number, number, string][] = [
          [posViol, "reach", `${side}Arm`, positionMiss, Film.FILM_REFINEMENT, "m"],
          [rotViol, "rotation", `${side}Hand`, rotationMissRad, Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD, "rad"],
          [romViol, "rom", worstRomJoint, romExcessDeg, Rom.ROM_TOLERANCE, "deg"],
          [selfViol, "selfCollision", selfWhere || `${side}Arm`, selfDepth, clearanceLimit, "m"],
          [cpViol, "partnerCollision", counterpartWhere || `${side}Arm`, counterpartDepth, clearanceLimit, "m"],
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

  // Stage A: closed-form fast path at phi = 0, extra = seed (0 LM iterations, 0 Jacobians).
  const initial = evaluateAll(0, seedExtra);
  if ("success" in initial) return initial;
  if (initial.allAdmitted) {
    return {
      success: true,
      value: {
        swivelDegrees: 0,
        extra: seedExtra,
        keyPoses: initial.keys.map((k) => k.fitted!),
        poleAt: (owner, wristPosition) => rotateSwivelPole(owner, side, wristPosition, 0, fixedPoleAnchors[0]),
        lmIterations: 0,
      },
    };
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

  // Stage B: coupled G1 projected LM over (phi, ...extra).
  const hasFreeSwivel = !explicitPole;
  const n = (hasFreeSwivel ? 1 : 0) + seedExtra.length;
  const extraScale = extra?.scale ?? lever * Q.DEG2RAD;

  if (n === 0) {
    const worstKey = keys[initial.worstKeyIndex]!;
    return motionFailure(
      "motion.reach",
      initial.worstCause === "rom" ? "range" : "reach",
      initial.worstMeasured,
      `an admissible arm pose within ${initial.worstBound} ${initial.worstUnit}`,
      `Fixed pole arm constraint failed on ${initial.worstLabel}.`,
      [action, side],
      {
        termination: "infeasible",
        witness: {
          filmSecond: worstKey.instant.filmSecond,
          task: `armSwivel:${side}:${initial.worstCause}:${initial.worstLabel}`,
          ...(initial.worstCause === "rom" ? { romExcessDegrees: initial.worstMeasured } : {}),
          ...(initial.worstCause === "reach" ? { positionMetres: initial.worstMeasured } : {}),
          measured: initial.worstMeasured,
          bound: initial.worstBound,
          unit: initial.worstUnit,
          signedSlack: initial.worstBound - initial.worstMeasured,
          iterations: 0,
        },
      },
    );
  }

  const project = (values: readonly number[]): number[] => {
    if (!hasFreeSwivel) return extra!.project(values);
    const phi = Math.max(-360, Math.min(360, values[0]!));
    if (!extra) return [phi];
    return [phi, ...extra.project(values.slice(1))];
  };

  const descend = K.prepareDescendDigitTasks(n, project);
  let totalIterations = 0;
  let lastTermination: AutoMovieSolverTermination = "stalled";
  let lastGainRatio: number | null = null;
  let bestSummary: IEvalSummary = initial;

  let admittedBest: {
    readonly swivelDegrees: number;
    readonly extra: number[];
    readonly summary: IEvalSummary;
    readonly cost: number;
  } | undefined;

  function considerAdmitted(swivelDeg: number, extraVals: readonly number[], summary: IEvalSummary): void {
    if (!summary.allAdmitted) return;
    const normalized = MathOps.shortestDegrees(swivelDeg);
    let cost = Math.abs(normalized) * Q.DEG2RAD * lever;
    for (let i = 0; i < extraVals.length; ++i) {
      cost += Math.abs(extraVals[i]! - seedExtra[i]!) * extraScale;
    }
    if (!admittedBest || cost < admittedBest.cost - 1e-9 ||
        (Math.abs(cost - admittedBest.cost) <= 1e-9 && normalized >= 0 && admittedBest.swivelDegrees < 0)) {
      admittedBest = { swivelDegrees: normalized, extra: [...extraVals], summary, cost };
    }
  }

  function runLmFrom(startSwivel: number, startExtra: readonly number[]): IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> | null {
    const start = hasFreeSwivel ? [startSwivel, ...startExtra] : [...startExtra];
    let fatal: IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> | null = null;
    let lastAllAdmitted = false;
    // Ceres EvaluationCallback (`ceres-solver/ceres-solver@70d6efc7c7`, BSD-3-Clause,
    // `include/ceres/evaluation_callback.h:61-80`): reuse accepted trial-step FK
    // when promoted to the next linearization point (`isNewPoint === false`).
    let preparedAt: readonly number[] | undefined;
    let preparedEval: IEvalSummary | IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> | undefined;
    const samePoint = (a: readonly number[] | undefined, b: readonly number[]): boolean =>
      a !== undefined && a.length === b.length && a.every((v, idx) => v === b[idx]);
    const evalAt = (at: readonly number[]): IEvalSummary | IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> => {
      if (preparedEval !== undefined && samePoint(preparedAt, at)) return preparedEval;
      const phi = hasFreeSwivel ? at[0]! : 0;
      const ext = hasFreeSwivel ? at.slice(1) : at;
      preparedEval = evaluateAll(phi, ext);
      preparedAt = at.slice();
      return preparedEval;
    };
    const result = descend({
      start,
      maxIterations: 32,
      secondaryAfterPrimary: true,
      relativeStepSize: 1e-5,
      stopAtTolerance: true,
      skipFinalJacobian: true,
      admitted: () => lastAllAdmitted,
      tolerance: () => 1e-6,
      prepare(x, _needJacobian, isNewPoint) {
        if (!isNewPoint && preparedEval !== undefined && samePoint(preparedAt, x)) return;
        evalAt(x);
      },
      read(at) {
        const phi = hasFreeSwivel ? at[0]! : 0;
        const ext = hasFreeSwivel ? at.slice(1) : at;
        const evaluated = evalAt(at);
        if ("success" in evaluated) {
          fatal = evaluated;
          lastAllAdmitted = false;
          return { primary: [lever], secondary: [], inequalities: [] };
        }
        lastAllAdmitted = evaluated.allAdmitted;
        const primary: number[] = [];
        const inequalities: number[] = [];
        for (let k = 0; k < evaluated.keys.length; ++k) {
          const item = evaluated.keys[k]!;
          primary.push(Math.max(0, item.positionMiss - Film.FILM_REFINEMENT * 0.5));
          primary.push(Math.max(0, item.rotationMissRad - Film.FILM_REFINEMENT_ANGLE * 0.5 * Q.DEG2RAD) * lever);
          primary.push(Math.max(0, item.romExcessDeg - Rom.ROM_TOLERANCE * 0.5) * Q.DEG2RAD * lever);
          for (const axisSlack of item.romSignedAxes) inequalities.push(axisSlack);
          if (selfPairs) {
            primary.push(Math.max(0, item.selfDepth - clearanceLimit * 0.95));
            inequalities.push(item.selfDepth - clearanceLimit);
          }
          if (counterpartPairs[k]) {
            primary.push(Math.max(0, item.counterpartDepth - clearanceLimit * 0.95));
            inequalities.push(item.counterpartDepth - clearanceLimit);
          }
        }
        const secondary: number[] = [];
        if (hasFreeSwivel) secondary.push(phi * Q.DEG2RAD * lever);
        for (let i = 0; i < ext.length; ++i) {
          secondary.push((ext[i]! - seedExtra[i]!) * extraScale);
        }
        return { primary, secondary, inequalities };
      },
    });
    if (fatal) return fatal;
    totalIterations += result.metrics.iterations;
    lastTermination = mapTermination(result.termination);
    lastGainRatio = result.metrics.finalGainRatio;
    const finalPhi = hasFreeSwivel ? result.values[0]! : 0;
    const finalExtra = hasFreeSwivel ? result.values.slice(1) : result.values;
    const verified = evaluateAll(finalPhi, finalExtra);
    if ("success" in verified) return verified;
    if (verified.totalViolation < bestSummary.totalViolation) bestSummary = verified;
    considerAdmitted(finalPhi, finalExtra, verified);
    return null;
  }

  // First try Stage B LM from (phi = 0, seed).
  const firstFail = runLmFrom(0, seedExtra);
  if (firstFail) return firstFail;

  // Non-convex collision obstacles around the torso can trap phi = 0 on the
  // blocked side of the swivel circle. Probe deterministic symmetric circle
  // angles ordered by |phi| and refine the best basins with G1 LM.
  if (hasFreeSwivel && !admittedBest) {
    const probes: { readonly angle: number; readonly summary: IEvalSummary }[] = [];
    for (const angle of CIRCLE_PROBE_DEGREES) {
      const probe = evaluateAll(angle, seedExtra);
      if ("success" in probe) return probe;
      if (probe.totalViolation < bestSummary.totalViolation) bestSummary = probe;
      if (probe.allAdmitted) considerAdmitted(angle, seedExtra, probe);
      probes.push({ angle, summary: probe });
    }
    const admittedAngles = probes.filter((p) => p.summary.allAdmitted);
    if (admittedAngles.length > 0) {
      // Refine the smallest-|phi| admitted angle (and its mirror sign if admitted) to minimize |phi|.
      const first = admittedAngles[0]!;
      const refineTargets = [first.angle];
      const mirror = admittedAngles.find((p) => p.angle === -first.angle);
      if (mirror) refineTargets.push(mirror.angle);
      for (const angle of refineTargets) {
        const fail = runLmFrom(angle, seedExtra);
        if (fail) return fail;
      }
    } else {
      // Refine the two lowest-violation basins on S^1.
      const ranked = [...probes].sort((a, b) =>
        a.summary.totalViolation - b.summary.totalViolation || Math.abs(a.angle) - Math.abs(b.angle),
      );
      for (const candidate of ranked.slice(0, 2)) {
        const fail = runLmFrom(candidate.angle, seedExtra);
        if (fail) return fail;
        if (admittedBest) break;
      }
    }
  }

  // Bisect back toward phi = 0 when a coarse probe or early-stopping LM landed
  // inside an admissible interval away from the reference/authored pole.
  if (admittedBest && hasFreeSwivel && !extra && Math.abs(admittedBest.swivelDegrees) > 0.5) {
    let lo = 0;
    let hi = admittedBest.swivelDegrees;
    for (let step = 0; step < 8; ++step) {
      const mid = (lo + hi) * 0.5;
      const ev = evaluateAll(mid, seedExtra);
      if ("success" in ev) return ev;
      if (ev.allAdmitted) {
        considerAdmitted(mid, seedExtra, ev);
        hi = mid;
      } else {
        lo = mid;
      }
    }
  }

  if (admittedBest) {
    const finalSwivel = admittedBest.swivelDegrees;
    return {
      success: true,
      value: {
        swivelDegrees: finalSwivel,
        extra: admittedBest.extra,
        keyPoses: admittedBest.summary.keys.map((k) => k.fitted!),
        poleAt: (owner, wristPosition) => rotateSwivelPole(owner, side, wristPosition, finalSwivel),
        lmIterations: totalIterations,
      },
    };
  }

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
