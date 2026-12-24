import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieSolverTermination,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePose,
  IAutoMovieSolverWitness,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { prepareArmRomInequalities } from "../human-goals/prepareArmRomInequalities";
import { rotateSwivelPole } from "../human-goals/rotateSwivelPole";
import { digitChains } from "../human-hand/digitChains";
import type { CoupledGripManifold } from "./CoupledGripManifold";
import type { ICoupledGripProps } from "./ICoupledGripProps";
import type { ICoupledGripResult } from "./ICoupledGripResult";
import { transverseWrap } from "./transverseWrap";

const AXIAL_WRAPS: readonly Frame["rotation"][] = [
  { x: 1, y: 0, z: 0, w: 0 },
  { x: 0, y: 0, z: 1, w: 0 },
];

/**
 * Unified coupled grip solver shared by `selectLiftGrip` and `prepareUseHandle`.
 *
 * Solves one rigid prop-local attachment on the declared handle symmetry manifold
 * jointly with optional presentation roll, bounded downstream contact spins,
 * bounded shaft-opening inclination, and per-key elbow swivel using Ceres
 * projected Levenberg-Marquardt (`prepareDescendDigitTasks`) when the Stage-0
 * zero-Jacobian closed-form fast path does not admit all keys.
 */
export function solveCoupledGrip(props: ICoupledGripProps): ICoupledGripResult {
  const { rig, side, action, grip, handle, manifold, keys, liftKeyCount, presentation } = props;
  const limb = `${side}Arm` as const;
  const upper: Bone = `${side}UpperArm`;
  const lower: Bone = `${side}LowerArm`;
  const hand: Bone = `${side}Hand`;
  const fit = prepareLimbFit(rig, limb);
  if (!fit || !rig.skeleton || !rig.human || !keys.length) {
    return {
      status: "missingEvidence",
      target: side,
      reason: "The performer lacks an articulated human arm or grip keys.",
    };
  }

  for (let k = 0; k < keys.length; ++k) {
    const actor = keys[k]!.actor;
    if (
      !actor.bones?.[Index[upper]] ||
      !actor.bones?.[Index[lower]] ||
      !actor.bones?.[Index[hand]]
    ) {
      return {
        status: "missingEvidence",
        target: actor.id,
        reason: `The performer lacks posed arm bones at key ${k} (${keys[k]!.time.toFixed(3)} s).`,
      };
    }
  }
  if (presentation) {
    const actor = presentation.actor;
    if (
      !actor.bones?.[Index[upper]] ||
      !actor.bones?.[Index[lower]] ||
      !actor.bones?.[Index[hand]]
    ) {
      return {
        status: "missingEvidence",
        target: actor.id,
        reason: "The performer lacks posed arm bones for tool presentation.",
      };
    }
  }

  const skeletonId = rig.skeleton.id;
  const parent = Rigid.prepareParent(grip);
  const geometry = props.checkSelfCollision === false
    ? undefined
    : (rig.geometry ?? rig.segments ?? rig.profile);
  const armBones = makeArmBones(side);
  const selfPairs = geometry
    ? preparePairs(geometry, null, armBones, true)
    : undefined;
  const slots = geometry
    ? geometry.segments.filter((s) => s.shapes.length).map(({ bone }) => ({
        bone,
        index: Index[bone as Bone],
      }))
    : [];
  const clearanceLimit = Film.FILM_SELF - Film.FILM_REFINEMENT;

  const firstBones = keys[0]!.actor.bones!;
  const upperLen = V.distance(
    firstBones[Index[upper]]!.worldPosition,
    firstBones[Index[lower]]!.worldPosition,
  );
  const lowerLen = V.distance(
    firstBones[Index[lower]]!.worldPosition,
    firstBones[Index[hand]]!.worldPosition,
  );
  const lever = upperLen + lowerLen > 0 ? upperLen + lowerLen : 0.6;
  const romInequalities = prepareArmRomInequalities(rig.skeleton, side, lever);

  const spinIndices: number[] = [];
  const openingIndices: number[] = [];
  for (let k = 0; k < keys.length; ++k) {
    if (keys[k]!.spin) spinIndices.push(k);
    if (keys[k]!.opening) openingIndices.push(k);
  }

  interface ICheckSummary {
    readonly admitted: boolean;
    readonly score: number;
    readonly poses: IAutoMoviePose[];
    readonly primary: number[];
    readonly inequalities: number[];
    readonly worstKeyIndex: number;
    readonly worstTime: number;
    readonly worstPosErr: number;
    readonly worstRomErr: number;
    readonly worstSelfDepth: number;
    readonly worstLabel: string;
  }

  function evaluateAttachment(
    attachment: Frame,
    gammaDeg: number,
    spinAngles: readonly number[],
    openingAngles: readonly number[],
    swivelDeg: number,
    carrySwivelDeg: number,
    presSwivelDeg: number,
    extraSwivelDeg: number,
  ): ICheckSummary {
    const poses: IAutoMoviePose[] = [];
    const primary: number[] = [];
    const inequalities: number[] = [];
    let admitted = true;
    let score = 0;
    let worstKeyIndex = 0;
    let worstTime = keys[0]!.time;
    let worstPosErr = 0;
    let worstRomErr = 0;
    let worstSelfDepth = 0;
    let worstLabel = `${side}Arm`;

    function evalOne(
      actor: typeof keys[number]["actor"],
      wrist: Frame,
      contact: Frame["position"],
      poleSwivelDeg: number,
      keyIdx: number,
      keyTime: number,
      recordPose: boolean,
    ): void {
      const basePose = actor.motion?.pose ??
        { skeleton: skeletonId, root: null, joints: [] };
      const bend = rotateSwivelPole(actor, side, wrist.position, poleSwivelDeg)
        ?? Rigid.preparePoint(actor.root)(actor.bones![Index[lower]]!.worldPosition);
      const res = fit!(
        actor.root,
        basePose,
        actor.bones!,
        {
          point: wrist.position,
          rotation: wrist.rotation,
          bend,
          reach: "exact",
          contact,
        },
        action,
      );
      let posErr = lever;
      let rotErr = Math.PI;
      let romErr = 90;
      let romLabel = `${side}Arm`;
      let selfDepth = 0;
      const payload = res.value;
      if (payload) {
        const obs = payload.observation;
        posErr = obs.positionErrorMetres;
        const handBone = payload.bones[Index[hand]];
        rotErr = handBone
          ? Q.angle(Q.multiply(actor.root.rotation, handBone.worldRotation), wrist.rotation)
          : Math.PI;
        romErr = 0;
        for (const lim of obs.limits) {
          if (lim.excessDegrees > romErr) {
            romErr = lim.excessDegrees;
            romLabel = `${lim.joint}.${lim.axis}`;
          }
        }
        romInequalities.append(payload.pose, payload.bones, inequalities);
        if (selfPairs && recordPose) {
          const frames = new Map<string, Frame>();
          for (const { bone, index } of slots) {
            const b = payload.bones[index];
            if (b) frames.set(bone, Rigid.bone(b));
          }
          selfDepth = selfPairs(frames, frames)?.depth ?? 0;
        }
        if (recordPose && res.success) poses.push(payload.pose);
      } else {
        romInequalities.appendPenalty(inequalities);
      }

      const posViol = Math.max(0, posErr - Film.FILM_REFINEMENT);
      const rotViol = Math.max(0, rotErr - Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD) *
        lever;
      const romViol = Math.max(0, romErr - Rom.ROM_TOLERANCE) *
        Q.DEG2RAD *
        lever;
      const selfViol = recordPose ? Math.max(0, selfDepth - clearanceLimit) : 0;

      // Include ROM and self-clearance excess in primary so LM actively drives
      // non-zero ROM/clearance violations to zero even when posErr = rotErr = 0.
      primary.push(
        posViol,
        rotViol,
        Math.max(0, romErr - Rom.ROM_TOLERANCE * 0.5) * Q.DEG2RAD * lever,
        recordPose ? Math.max(0, selfDepth - clearanceLimit * 0.95) : 0,
      );
      if (selfPairs && recordPose)
        inequalities.push(selfDepth - clearanceLimit);

      const keyScore = posViol + rotViol + romViol + selfViol;
      score += keyScore;

      const ok = res.success &&
        romErr <= Rom.ROM_TOLERANCE &&
        (!recordPose ||
        selfDepth <= clearanceLimit);
      if (!ok) {
        admitted = false;
        if (
          keyScore >
          worstPosErr + worstRomErr * Q.DEG2RAD * lever + worstSelfDepth
        ) {
          worstKeyIndex = keyIdx;
          worstTime = keyTime;
          worstPosErr = posErr;
          worstRomErr = romErr;
          worstSelfDepth = selfDepth;
          worstLabel = romErr > Rom.ROM_TOLERANCE ? romLabel : `${side}Arm`;
        }
      }
    }

    if (presentation) {
      const pres = presentation.wristAt(attachment, gammaDeg);
      evalOne(
        presentation.actor,
        pres.wrist,
        pres.contact,
        presSwivelDeg,
        -1,
        keys[0]!.time,
        false,
      );
    }

    let spinCursor = 0;
    let openCursor = 0;
    for (let k = 0; k < keys.length; ++k) {
      const key = keys[k]!;
      const isLift = k < liftKeyCount;
      if (key.spin) {
        const angle = spinAngles[spinCursor++] ?? key.spin.bias;
        for (const frame of key.spin.poses(angle)) {
          const wrist = parent(Rigid.prepareCompose(frame)(attachment));
          evalOne(
            key.actor,
            wrist,
            grip.position,
            isLift ? swivelDeg : extraSwivelDeg,
            k,
            key.time,
            false,
          );
        }
        continue;
      }
      if (key.opening) {
        const deg = openingAngles[openCursor++] ??
          ((key.opening.minDeg +
          key.opening.maxDeg) /
          2);
        for (const frame of key.opening.posesAt(deg)) {
          const wrist = parent(Rigid.prepareCompose(frame)(attachment));
          evalOne(
            key.actor,
            wrist,
            grip.position,
            isLift ? swivelDeg : extraSwivelDeg,
            k,
            key.time,
            false,
          );
        }
        continue;
      }
      const wrist = parent(key.carrySocket ?? key.place(attachment));
      const isCarryKey = key.carrySocket !== undefined ||
        (liftKeyCount >= 3 && k === liftKeyCount - 1) ||
        (liftKeyCount === 2 && manifold.kind === "precisionRound" && k === 1);
      const keySwivel = !isLift
        ? extraSwivelDeg
        : isCarryKey
          ? carrySwivelDeg
          : swivelDeg;
      evalOne(key.actor, wrist, grip.position, keySwivel, k, key.time, isLift);
    }

    const carryInteriorClear = (
      poseA: IAutoMoviePose,
      poseB: IAutoMoviePose,
    ): number => {
      if (!selfPairs || !rig.resolve) return 0;
      const armSet = new Set<Bone>([upper, lower, hand]);
      const mapA = new Map(poseA.joints.map((j) => [j.bone, j]));
      const mapB = new Map(poseB.joints.map((j) => [j.bone, j]));
      const baseJoints = poseA.joints.filter((j) => !armSet.has(j.bone));
      const upperItem = rig.skeleton!.bones.find((b) => b.bone === upper);
      const upperScan = upperItem?.constraint
        ? Rom.prepareScanJointRom(upper, upperItem.constraint)
        : null;
      const evalWithBow = (bowAbd: number, bowFlex: number): number => {
        let worst = 0;
        for (const u of [0.25, 0.5, 0.75]) {
          const s = Math.sin(Math.PI * u);
          const s2 = s * s;
          const joints = [...baseJoints];
          for (const bone of armSet) {
            const ja = mapA.get(bone);
            const jb = mapB.get(bone);
            const af = ja?.flexion ??
              0, aa = ja?.abduction ??
              0, at = ja?.twist ??
              0;
            const bf = jb?.flexion ??
              0, ba = jb?.abduction ??
              0, bt = jb?.twist ??
              0;
            const joint = {
              bone,
              flexion: af + (bf - af) * u + (bone === upper ? bowFlex * s2 : 0),
              abduction: aa + (ba - aa) * u + (bone === upper ? bowAbd * s2 : 0),
              twist: at + (bt - at) * u,
            };
            if (bone === upper && upperScan) {
              let romFail = false;
              upperScan(joint, (_axis, _actual, excess) => {
                if (excess > Rom.ROM_TOLERANCE) romFail = true;
              });
              if (romFail) return Infinity;
            }
            joints.push(joint);
          }
          const resolved = rig.resolve!({ ...poseA, joints });
          const frames = new Map<string, Frame>();
          for (const { bone, index } of slots) {
            const b = resolved[index];
            if (b) frames.set(bone, Rigid.bone(b));
          }
          const depth = selfPairs(frames, frames)?.depth ?? 0;
          if (depth > worst) worst = depth;
        }
        return worst;
      };
      let best = evalWithBow(0, 0);
      if (best <= clearanceLimit) return best;
      // Match prepareGripGoals's smooth C-infinity 2-axis shoulder bow detour so
      // carry endpoints that admit a ROM-certified clear detour are admitted.
      for (const [bowAbd, bowFlex] of [
        [15, 0],
        [30, 0],
        [45, 0],
        [60, 0],
        [30, -20],
        [30, 20],
        [45, -20],
        [45, 20],
        [45, -40],
        [60, -20],
      ] as const) {
        const d = evalWithBow(bowAbd, bowFlex);
        if (d < best) best = d;
        if (best <= clearanceLimit) return best;
      }
      return best;
    };

    if (selfPairs && liftKeyCount >= 3) {
      if (poses.length === liftKeyCount) {
        const carryDepth = carryInteriorClear(
          poses[liftKeyCount - 2]!,
          poses[liftKeyCount - 1]!,
        );
        inequalities.push(carryDepth - clearanceLimit);
        const carryViol = Math.max(0, carryDepth - clearanceLimit);
        primary.push(Math.max(0, carryDepth - clearanceLimit * 0.95));
        score += carryViol;
        if (carryDepth > clearanceLimit) {
          admitted = false;
          if (
            carryViol >
            worstPosErr + worstRomErr * Q.DEG2RAD * lever + worstSelfDepth
          ) {
            worstKeyIndex = liftKeyCount - 1;
            worstTime =
              (keys[liftKeyCount -
              2]!.time +
              keys[liftKeyCount -
              1]!.time) / 2;
            worstSelfDepth = carryDepth;
            worstLabel = `${side}Arm`;
          }
        }
      } else {
        inequalities.push(lever);
        primary.push(lever);
      }
    }

    return {
      admitted: admitted && poses.length === liftKeyCount,
      score,
      poses,
      primary,
      inequalities,
      worstKeyIndex,
      worstTime,
      worstPosErr,
      worstRomErr,
      worstSelfDepth,
      worstLabel,
    };
  }

  // Stage 0: test supplied closed-form seeds (zero LM iterations, zero Jacobians).
  const defaultSpins = spinIndices.map((k) => keys[k]!.spin!.bias);
  const defaultOpenings = openingIndices.map((k) => {
    const op = keys[k]!.opening!;
    return (op.minDeg + op.maxDeg) / 2;
  });
  let tried = 0;
  let bestMiss: ICheckSummary | undefined;

  if (
    props.stage0Seeds &&
    props.stage0Seeds.length > 0 &&
    spinIndices.length === 0 &&
    !presentation
  ) {
    for (const seed of props.stage0Seeds) {
      ++tried;
      const summary = evaluateAttachment(
        seed,
        0,
        defaultSpins,
        defaultOpenings,
        0,
        0,
        0,
        0,
      );
      if (!bestMiss || summary.score < bestMiss.score) bestMiss = summary;
      if (summary.admitted) {
        return {
          status: "admitted",
          handle: seed,
          poses: summary.poses,
          lmIterations: 0,
        };
      }
    }
  }

  // Stage 1: Coupled G1 projected LM per discrete topological branch over
  // attachment manifold (using Ceres SO(3) unit-quaternion manifold on ball
  // grips), presentation roll, bounded spins/openings, lift swivel, an
  // independent carry swivel for joint-space carrySocket endpoints, and an
  // independent swivel for downstream subsequent-action keys.
  const isBall = manifold.kind === "ball";
  const hasAlong = manifoldHasAlong(manifold);
  const maxAlongCm = hasAlong && manifold.kind === "round"
    ? manifold.maxAlong! * 100
    : 0;
  const hasCarry = liftKeyCount >= 3 ||
    (liftKeyCount === 2 && manifold.kind === "precisionRound") ||
    keys.some((k) => k.carrySocket !== undefined);
  const hasExtra = keys.length > liftKeyCount;
  const xiTangentDim = manifoldDim(manifold);
  const xiAmbientDim = isBall ? 4 : xiTangentDim;
  const hasPres = presentation !== undefined;
  const gammaIdx = xiAmbientDim;
  const spinOffset = gammaIdx + (hasPres ? 1 : 0);
  const openOffset = spinOffset + spinIndices.length;
  const swivelIdx = openOffset + openingIndices.length;
  const carrySwivelIdx = swivelIdx + 1;
  const presSwivelIdx = carrySwivelIdx + (hasCarry ? 1 : 0);
  const extraSwivelIdx = presSwivelIdx + (hasPres ? 1 : 0);
  const tailDim = (hasPres ? 1 : 0) + spinIndices.length + openingIndices.length + 1 +
    (hasCarry ? 1 : 0) + (hasPres ? 1 : 0) + (hasExtra ? 1 : 0);
  const n = xiTangentDim + tailDim;
  const manifolds: readonly K.IManifoldBlock[] | undefined = isBall
    ? [
        { type: "so3", ambientOffset: 0 },
        ...(tailDim > 0 ? [{ type: "euclidean" as const, ambientOffset: 4, size: tailDim }] : []),
      ]
    : undefined;

  const swScale = isBall ? Q.DEG2RAD : 1;
  const swBound = isBall ? Math.PI : 180;
  const project = (values: readonly number[]): number[] => {
    const out = [...values];
    if (isBall) {
      const q = unitQuat(out[0]!, out[1]!, out[2]!, out[3]!);
      out[0] = q.x;
      out[1] = q.y;
      out[2] = q.z;
      out[3] = q.w;
    } else if (hasAlong) {
      out[0] = Math.max(-360, Math.min(360, out[0]!));
      out[1] = Math.max(-maxAlongCm, Math.min(maxAlongCm, out[1]!));
    } else {
      for (let i = 0; i < xiAmbientDim; ++i) {
        out[i] = Math.max(-360, Math.min(360, out[i]!));
      }
    }
    if (hasPres) out[gammaIdx] = Math.max(-360, Math.min(360, out[gammaIdx]!));
    for (let i = 0; i < spinIndices.length; ++i) {
      const sp = keys[spinIndices[i]!]!.spin!;
      out[spinOffset +
        i] =
        Math.max(sp.from, Math.min(sp.to, out[spinOffset + i]!));
    }
    for (let i = 0; i < openingIndices.length; ++i) {
      const op = keys[openingIndices[i]!]!.opening!;
      out[openOffset +
        i] =
        Math.max(op.minDeg, Math.min(op.maxDeg, out[openOffset + i]!));
    }
    out[swivelIdx] = Math.max(-swBound, Math.min(swBound, out[swivelIdx]!));
    if (hasCarry)
      out[carrySwivelIdx] =
        Math.max(-swBound, Math.min(swBound, out[carrySwivelIdx]!));
    if (hasPres)
      out[presSwivelIdx] =
        Math.max(-swBound, Math.min(swBound, out[presSwivelIdx]!));
    if (hasExtra)
      out[extraSwivelIdx] =
        Math.max(-swBound, Math.min(swBound, out[extraSwivelIdx]!));
    return out;
  };

  const descend = K.prepareDescendDigitTasks(n, project);
  const branchCount = manifoldBranchCount(manifold);

  // Build coarse deterministic initial seeds per branch (evaluated without LM first to rank basins).
  const initialSeeds: { readonly branch: number; readonly x0: number[]; readonly score: number }[] = [];
  const s2 = Math.SQRT1_2;
  const baseXiSeeds: number[][] = xiTangentDim === 0
    ? [[]]
    : xiTangentDim === 1
      ? [[0], [45], [-45], [90], [-90], [135], [-135], [180]]
      : hasAlong
        ? [
            [0, 0],
            [45, 0],
            [-45, 0],
            [90, 0],
            [-90, 0],
            [135, 0],
            [-135, 0],
            [180, 0],
          ]
        : [
            [0, 0, 0, 1],
            [s2, 0, 0, s2],
            [-s2, 0, 0, s2],
            [0, s2, 0, s2],
            [0, -s2, 0, s2],
            [0, 0, s2, s2],
            [0, 0, -s2, s2],
            [1, 0, 0, 0],
            [0, 1, 0, 0],
            [0, 0, 1, 0],
          ];
  const gammaSeeds = hasPres ? [0, 90, -90, 180] : [0];
  const singleSpinSeeds: readonly number[] | undefined = spinIndices.length === 1
    ? (() => {
      const sp = keys[spinIndices[0]!]!.spin!;
      const clamp = (deg: number) => Math.max(sp.from, Math.min(sp.to, deg));
      const wrap = (deg: number) => {
        let a = deg;
        while (a > 180) a -= 360;
        while (a < -180) a += 360;
        return clamp(a);
      };
      return [...new Set([
        clamp(sp.bias),
        wrap(sp.bias + 90),
        wrap(sp.bias - 90),
        wrap(sp.bias + 180),
      ])];
    })()
    : undefined;
  const swivelPairs: readonly (readonly [number, number])[] = hasCarry
    ? isBall
      ? [
          [0, 0],
          [0, 45],
          [0, -45],
          [0, 90],
          [0, -90],
          [45, 45],
          [-45, -45],
          [90, 90],
          [-90, -90],
          [-120, -120],
          [120, 120],
        ]
      : [
          [0, 0],
          [0, 45],
          [0, -45],
          [0, 90],
          [0, -90],
          [45, 45],
          [-45, -45],
          [90, 90],
          [-90, -90],
        ]
    : isBall
      ? [
          [0, 0],
          [45, 45],
          [-45, -45],
          [90, 90],
          [-90, -90],
          [-120, -120],
          [120, 120],
        ]
      : [
          [0, 0],
          [45, 45],
          [-45, -45],
          [90, 90],
          [-90, -90],
        ];

  for (let b = 0; b < branchCount; ++b) {
    const branchCandidates: {
      readonly x0: number[];
      readonly score: number;
      readonly xi0: number;
      readonly swivel0: number;
      readonly carry0: number;
      readonly xiIdx: number;
    }[] = [];
    for (let xiIdx = 0; xiIdx < baseXiSeeds.length; ++xiIdx) {
      const xi = baseXiSeeds[xiIdx]!;
      const att = buildAttachment(handle, manifold, b, xi);
      for (const gamma of gammaSeeds) {
        let bestSpinForPair: readonly number[] = defaultSpins;
        for (const [sw, csw] of swivelPairs) {
          const spinTrials: readonly (readonly number[])[] =
            singleSpinSeeds && (xiTangentDim === 0 || (sw === 0 && csw === 0))
              ? singleSpinSeeds.map((a) => [a])
              : [bestSpinForPair];
          let localBestScore = Infinity;
          for (const spins of spinTrials) {
            const x0 = [
              ...xi,
              ...(hasPres ? [gamma] : []),
              ...spins,
              ...defaultOpenings,
              sw * swScale,
              ...(hasCarry ? [csw * swScale] : []),
              ...(hasPres ? [0] : []),
              ...(hasExtra ? [0] : []),
            ];
            ++tried;
            const summary = evaluateAttachment(
              att,
              gamma,
              spins,
              defaultOpenings,
              sw,
              csw,
              0,
              0,
            );
            if (!bestMiss || summary.score < bestMiss.score) bestMiss = summary;
            if (summary.score < localBestScore) {
              localBestScore = summary.score;
              if (sw === 0 && csw === 0) bestSpinForPair = spins;
            }
            if (summary.admitted) {
              const solvedSpins = (spinIndices.length > 0 || openingIndices.length > 0)
                ? new Map<object, number>()
                : undefined;
              if (solvedSpins) {
                for (let i = 0; i < spinIndices.length; ++i) {
                  const sp = keys[spinIndices[i]!]!.spin!;
                  if (sp.stage) solvedSpins.set(sp.stage, spins[i]!);
                }
                for (let i = 0; i < openingIndices.length; ++i) {
                  const op = keys[openingIndices[i]!]!.opening!;
                  if (op.stage) solvedSpins.set(op.stage, defaultOpenings[i]!);
                }
              }
              return {
                status: "admitted",
                handle: att,
                poses: summary.poses,
                ...(solvedSpins ? { solvedSpins } : {}),
                ...(Math.abs(sw) > Film.FILM_REFINEMENT_ANGLE ? { swivelDeg: sw } : {}),
                lmIterations: 0,
              };
            }
            branchCandidates.push({
              x0,
              score: summary.score,
              xi0: xi[0] ?? 0,
              swivel0: sw,
              carry0: csw,
              xiIdx,
            });
          }
        }
      }
    }
    branchCandidates.sort((a, c) => a.score - c.score);
    const first = branchCandidates[0];
    if (first) {
      initialSeeds.push({ branch: b, x0: first.x0, score: first.score });
      if (xiTangentDim === 1 || hasAlong) {
        const distinct = branchCandidates.find((c) => {
          const d = Math.abs(c.xi0 - first.xi0);
          return Math.min(d, 360 - d) >= 90;
        });
        if (distinct) {
          initialSeeds.push({
            branch: b,
            x0: distinct.x0,
            score: distinct.score,
          });
        }
        const distinctSwivel = branchCandidates.find((c) =>
          c !== first && c !== distinct && Math.abs(c.swivel0 - first.swivel0) >= 60);
        if (distinctSwivel) {
          initialSeeds.push({
            branch: b,
            x0: distinctSwivel.x0,
            score: distinctSwivel.score,
          });
        }
      } else if (isBall) {
        const distinctXi = branchCandidates.find(
          (c) => c.xiIdx !== first.xiIdx,
        );
        if (distinctXi) {
          initialSeeds.push({
            branch: b,
            x0: distinctXi.x0,
            score: distinctXi.score,
          });
        }
        const distinctCarry = branchCandidates.find((c) =>
          c !== first && c !== distinctXi &&
          (Math.abs(c.carry0 - first.carry0) >= 45 || Math.abs(c.swivel0 - first.swivel0) >= 45));
        if (distinctCarry) {
          initialSeeds.push({
            branch: b,
            x0: distinctCarry.x0,
            score: distinctCarry.score,
          });
        }
      }
    }
  }

  // Rank branches by best basin violation and run coupled G1 projected LM across branches.
  initialSeeds.sort((a, b) => a.score - b.score || a.branch - b.branch);
  let totalIterations = 0;
  let lastTermination: AutoMovieSolverTermination = "exhausted";
  let lastGainRatio: number | null = null;

  for (const candidate of initialSeeds) {
    const branch = candidate.branch;
    // Ceres EvaluationCallback (`ceres-solver/ceres-solver@70d6efc7c7`, BSD-3-Clause,
    // `include/ceres/evaluation_callback.h:61-80`): reuse accepted trial-step FK
    // when promoted to the next linearization point (`isNewPoint === false`).
    let preparedAt: readonly number[] | undefined;
    let preparedEv: ICheckSummary | undefined;
    const samePoint = (
      a: readonly number[] | undefined,
      b: readonly number[],
    ): boolean =>
      a !== undefined &&
        a.length === b.length &&
        a.every((v, idx) => v === b[idx]);
    const evalVector = (at: readonly number[]): ICheckSummary => {
      if (preparedEv !== undefined && samePoint(preparedAt, at))
        return preparedEv;
      const xi = at.slice(0, xiAmbientDim);
      const gamma = hasPres ? at[gammaIdx]! : 0;
      const spins = at.slice(spinOffset, openOffset);
      const openings = at.slice(openOffset, swivelIdx);
      const swivel = at[swivelIdx]! / swScale;
      const carrySwivel = hasCarry ? at[carrySwivelIdx]! / swScale : swivel;
      const presSwivel = hasPres ? at[presSwivelIdx]! / swScale : 0;
      const extraSwivel = hasExtra ? at[extraSwivelIdx]! / swScale : swivel;
      const att = buildAttachment(handle, manifold, branch, xi);
      preparedEv =
        evaluateAttachment(att, gamma, spins, openings, swivel, carrySwivel, presSwivel, extraSwivel);
      preparedAt = at.slice();
      return preparedEv;
    };
    const lm = descend({
      start: candidate.x0,
      ...(manifolds ? { manifolds } : {}),
      maxIterations: isBall ? 48 : 32,
      secondaryAfterPrimary: true,
      stopAtTolerance: true,
      skipFinalJacobian: true,
      relativeStepSize: isBall ? 1e-4 : 1e-5,
      tolerance: () => 0,
      admitted(_at, reading) {
        if (reading.primary.some((v) => v > 0)) return false;
        if (reading.inequalities?.some((v) => v > 0)) return false;
        return true;
      },
      prepare(x, _needJacobian, isNewPoint) {
        if (!isNewPoint && preparedEv !== undefined && samePoint(preparedAt, x))
          return;
        evalVector(x);
      },
      read(at) {
        const ev = evalVector(at);
        const sw = at[swivelIdx]! / swScale;
        const secondary: number[] = [sw * Q.DEG2RAD * lever];
        if (hasCarry)
          secondary.push((at[carrySwivelIdx]! / swScale) * Q.DEG2RAD * lever);
        if (hasPres)
          secondary.push((at[presSwivelIdx]! / swScale) * Q.DEG2RAD * lever);
        if (hasExtra)
          secondary.push((at[extraSwivelIdx]! / swScale) * Q.DEG2RAD * lever);
        return { primary: ev.primary, secondary, inequalities: ev.inequalities };
      },
    });
    totalIterations += lm.metrics.iterations;
    lastTermination = mapTermination(lm.termination);
    lastGainRatio = lm.metrics.finalGainRatio;

    // Independent post-solve full-FK verification (never trust linearization).
    const xi = lm.values.slice(0, xiAmbientDim);
    const gamma = hasPres ? lm.values[gammaIdx]! : 0;
    const spins = lm.values.slice(spinOffset, openOffset);
    const openings = lm.values.slice(openOffset, swivelIdx);
    const swivel = lm.values[swivelIdx]! / swScale;
    const carrySwivel = hasCarry
      ? lm.values[carrySwivelIdx]! / swScale
      : swivel;
    const presSwivel = hasPres ? lm.values[presSwivelIdx]! / swScale : 0;
    const extraSwivel = hasExtra
      ? lm.values[extraSwivelIdx]! / swScale
      : swivel;
    const att = buildAttachment(handle, manifold, branch, xi);
    const verified = evaluateAttachment(
      att,
      gamma,
      spins,
      openings,
      swivel,
      carrySwivel,
      presSwivel,
      extraSwivel,
    );
    if (!bestMiss || verified.score < bestMiss.score) bestMiss = verified;
    if (verified.admitted) {
      const solvedSpins = (spinIndices.length > 0 || openingIndices.length > 0)
        ? new Map<object, number>()
        : undefined;
      if (solvedSpins) {
        for (let i = 0; i < spinIndices.length; ++i) {
          const sp = keys[spinIndices[i]!]!.spin!;
          if (sp.stage) solvedSpins.set(sp.stage, spins[i]!);
        }
        for (let i = 0; i < openingIndices.length; ++i) {
          const op = keys[openingIndices[i]!]!.opening!;
          if (op.stage) solvedSpins.set(op.stage, openings[i]!);
        }
      }
      return {
        status: "admitted",
        handle: att,
        poses: verified.poses,
        ...(solvedSpins ? { solvedSpins } : {}),
        ...(Math.abs(swivel) > Film.FILM_REFINEMENT_ANGLE ? { swivelDeg: swivel } : {}),
        ...(hasCarry && liftKeyCount === 2 && Math.abs(carrySwivel - swivel) > Film.FILM_REFINEMENT_ANGLE
          ? { endSwivelDeg: carrySwivel } : {}),
        lmIterations: totalIterations,
      };
    }
  }

  const miss = bestMiss!;
  const romFailed = miss.worstRomErr > Rom.ROM_TOLERANCE;
  const selfFailed = !romFailed && miss.worstSelfDepth > clearanceLimit;
  const witness: IAutoMovieSolverWitness = {
    filmSecond: miss.worstTime,
    task: `coupledGrip:${side}:${miss.worstLabel}`,
    ...(miss.worstPosErr > Film.FILM_REFINEMENT ? { positionMetres: miss.worstPosErr } : {}),
    ...(romFailed ? { romExcessDegrees: miss.worstRomErr } : {}),
    ...(miss.worstSelfDepth > clearanceLimit ? { clearanceMetres: clearanceLimit - miss.worstSelfDepth } : {}),
    measured: romFailed
      ? miss.worstRomErr
      : selfFailed
        ? miss.worstSelfDepth
        : miss.worstPosErr,
    bound: romFailed
      ? Rom.ROM_TOLERANCE
      : selfFailed
        ? clearanceLimit
        : Film.FILM_REFINEMENT,
    unit: romFailed ? "deg" : "m",
    signedSlack: romFailed
      ? Rom.ROM_TOLERANCE - miss.worstRomErr
      : selfFailed
        ? clearanceLimit - miss.worstSelfDepth
        : Film.FILM_REFINEMENT - miss.worstPosErr,
    iterations: totalIterations,
    gainRatio: lastGainRatio,
  };
  return {
    status: "undecided",
    termination: lastTermination,
    reason: `Coupled grip solver stopped (${lastTermination}, ${totalIterations} LM iters, ${tried} seeds); worst miss at key ${miss.worstKeyIndex} (${miss.worstTime.toFixed(3)} s): pos ${(miss.worstPosErr * 1000).toFixed(2)} mm, ROM ${miss.worstRomErr.toFixed(2)} deg, self ${(miss.worstSelfDepth * 1000).toFixed(2)} mm.`,
    witness,
    triedCandidates: tried,
  };
}

function unitQuat(
  x: number,
  y: number,
  z: number,
  w: number,
): Frame["rotation"] {
  const len = Math.hypot(x, y, z, w);
  if (len <= 0) return Q.identity();
  return { x: x / len, y: y / len, z: z / len, w: w / len };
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

function mapTermination(
  termination: K.DigitTaskDescentTermination,
): AutoMovieSolverTermination {
  if (termination === "nonfinite") return "nonfinite";
  if (termination === "singular") return "singular";
  if (termination === "maxIterations") return "exhausted";
  return "stalled";
}

function manifoldBranchCount(manifold: CoupledGripManifold): number {
  if (manifold.kind === "half") return manifold.diameter !== undefined ? 4 : 2;
  if (manifold.kind === "round") return manifold.includeAxial ? 4 : 2;
  if (manifold.kind === "precisionRound") return 4;
  return 1;
}

function manifoldHasAlong(manifold: CoupledGripManifold): boolean {
  return manifold.kind === "round" &&
    manifold.maxAlong !== undefined &&
    manifold.maxAlong > 0;
}

function manifoldDim(manifold: CoupledGripManifold): number {
  if (manifold.kind === "fixed" || manifold.kind === "half") return 0;
  if (manifold.kind === "ball") return 3;
  if (manifoldHasAlong(manifold)) return 2;
  return 1;
}

function buildAttachment(
  handle: Frame,
  manifold: CoupledGripManifold,
  branch: number,
  xi: readonly number[],
): Frame {
  if (manifold.kind === "fixed") return handle;
  if (manifold.kind === "half") {
    if (manifold.diameter !== undefined) {
      const halfTurn = branch >= 2;
      const roll = halfTurn ? { x: 1, y: 0, z: 0, w: 0 } : Q.identity();
      const wrap = branch % 2 === 0 ? transverseWrap(1) : transverseWrap(-1);
      return Rigid.prepareCompose(handle)({
        position: Q.rotateVector(roll, { x: 0, y: manifold.diameter / 2, z: 0 }),
        rotation: Q.multiply(roll, wrap),
      });
    }
    return branch === 0
      ? handle
      : {
          position: handle.position,
          rotation: Q.multiply(handle.rotation, { x: 1, y: 0, z: 0, w: 0 }),
        };
  }
  if (manifold.kind === "opposed") {
    // Pure in-plane spin about local handle normal (+Y): 0 deg normal tilt.
    const psi = xi[0] ?? 0;
    const spin = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(psi);
    const localRot = Q.multiply(spin, manifold.baseRotation);
    if (manifold.diameter !== undefined) {
      return Rigid.prepareCompose(handle)({
        position: { x: 0, y: manifold.diameter / 2, z: 0 },
        rotation: localRot,
      });
    }
    return {
      position: handle.position,
      rotation: Q.multiply(handle.rotation, localRot),
    };
  }
  if (manifold.kind === "round") {
    const theta = xi[0] ?? 0;
    const alongMetres = manifoldHasAlong(manifold) ? (xi[1] ?? 0) * 0.01 : 0;
    const roll = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(theta);
    const wrap = branch === 0
      ? transverseWrap(1)
      : branch === 1
        ? transverseWrap(-1)
        : branch === 2
          ? AXIAL_WRAPS[0]!
          : AXIAL_WRAPS[1]!;
    const radial = Q.rotateVector(roll, {
      x: 0,
      y: manifold.diameter / 2,
      z: 0,
    });
    return Rigid.prepareCompose(handle)({
      position: { x: radial.x + alongMetres, y: radial.y, z: radial.z },
      rotation: Q.multiply(roll, wrap),
    });
  }
  if (manifold.kind === "precisionRound") {
    const theta = xi[0] ?? 0;
    const roll = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(theta);
    const wrap = branch === 0
      ? Q.identity()
      : branch === 1
        ? { x: 0, y: 0, z: 1, w: 0 }
        : branch === 2
          ? transverseWrap(1)
          : transverseWrap(-1);
    return {
      position: handle.position,
      rotation: Q.multiply(handle.rotation, Q.multiply(roll, wrap)),
    };
  }
  // Sphere / ball: unit quaternion SO(3) manifold block `[x, y, z, w]`
  // (`ceres-solver/ceres-solver@70d6efc7c7`, BSD-3-Clause, `include/ceres/manifold.h:126-180`).
  const q = unitQuat(xi[0] ?? 0, xi[1] ?? 0, xi[2] ?? 0, xi[3] ?? 1);
  return {
    position: handle.position,
    rotation: Q.multiply(q, manifold.seedRotation),
  };
}
