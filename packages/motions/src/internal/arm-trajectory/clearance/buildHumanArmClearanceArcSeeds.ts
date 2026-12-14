import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePlaceHumanArm } from "../../arm-placement/preparePlaceHumanArm";
import { prepareResolveHumanArmChain } from "../../arm-placement/prepareResolveHumanArmChain";
import { UP } from "../../reference-frames/UP";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import { prepareRanged as humanArmTrajectoryModelPrepareRanged } from "../human-arm-trajectory-model/prepareRanged";
import { prepareDeepest as humanArmTrajectoryPairsPrepareDeepest } from "../human-arm-trajectory-pairs/prepareDeepest";
import type { IHumanArmSwivelKeyFrame } from "../kinematics/IHumanArmSwivelKeyFrame";
import { prepareHumanArmSwivelKey } from "../kinematics/prepareHumanArmSwivelKey";

const SWIVEL_SAMPLES: readonly number[] = [-120, -90, -60, -30, 0, 30, 60, 90, 120];

/**
 * Construct up to three deterministic homotopy-distinct lateral/overhead
 * clearance-arc seeds across obstructed free sub-intervals while keeping all
 * constrained site waypoints pinned (TrajOpt InitInfo::GIVEN_TRAJ, Schulman
 * et al. 2014; MoveIt2 Cartesian mid-arc seeding).
 *
 * Parameter local: The local repair window context.
 * Parameter seed: The current trajectory coordinates on the local window.
 * Parameter evaluation: The evaluation of the failing trajectory on the local window.
 * Returns: Up to three candidate window coordinate arrays ready for SQP seeding.
 */
export function buildHumanArmClearanceArcSeeds(
  local: IHumanArmTrajectoryModelContext,
  seed: readonly (readonly number[])[][],
  evaluation: IEvaluation,
): number[][][][] {
  if (local.still || local.n < 3) return [];
  const pins: number[] = [0];
  for (let k: number = 1; k < local.n - 1; ++k) {
    if (local.sites.some((sites) => sites[k] !== undefined)) pins.push(k);
  }
  if (!local.open) pins.push(local.n - 1);
  if (pins.length < 2) return [];

  const { share }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const candidates: number[][][][] = [0, 1, 2, 3, 4, 5, 6].map((): number[][][] =>
    seed.map((arm: readonly (readonly number[])[]): number[][] =>
      arm.map((q: readonly number[]): number[] => [...q]),
    ),
  );
  const changed: boolean[] = [false, false, false, false, false, false, false];

  for (let a: number = 0; a < local.setups.length; ++a) {
    const setup: IAutoMovieMotionHumanArmGeometry.ISetup = local.setups[a]!;
    const resolveOf: ReturnType<typeof prepareResolveHumanArmChain> =
      prepareResolveHumanArmChain(setup);
    const placeOf: ReturnType<typeof preparePlaceHumanArm> =
      preparePlaceHumanArm(setup, true);
    const keyOf: (k: number) => IHumanArmSwivelKeyFrame =
      prepareHumanArmSwivelKey(local, a);
    const ranged: ReturnType<typeof humanArmTrajectoryModelPrepareRanged> =
      humanArmTrajectoryModelPrepareRanged(local, a);
    const maxReach: number =
      0.95 * (setup.body.measure.upperArm + setup.body.measure.forearm);
    const sideSign: number = setup.rest.upper.translation.x >= 0 ? 1 : -1;

    for (let p: number = 0; p + 1 < pins.length; ++p) {
      const p0: number = pins[p]!;
      const p1: number = pins[p + 1]!;
      if (p1 - p0 <= 1) continue;

      let peakDepth: number = 0;
      let peakK: number = Math.floor((p0 + p1) / 2);
      let peakNormal: IAutoMovieVector3 | undefined;
      for (let k: number = p0; k <= p1; ++k) {
        const sweeps = evaluation.swept[a]?.[k];
        if (sweeps !== undefined) {
          for (const sweep of sweeps) {
            const depth: number = sweep.lower - sweep.clear;
            if (depth > peakDepth) {
              peakDepth = depth;
              peakK = k;
              const shape = local.frames[a]![k]!.shapes[sweep.shape]!;
              const away: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
                sweep.start,
                shape.centre,
              );
              peakNormal =
                AutoMovieEngineVector3.length(away) > 1e-6
                  ? AutoMovieEngineVector3.normalize(away)
                  : undefined;
            }
          }
        }
        const deepest = evaluation.pairs[a]?.[k]?.deepest;
        if (k > p0 && k < p1 && deepest !== undefined) {
          for (const pair of deepest) {
            if (pair.rested) continue;
            const depth: number = pair.short / 1000;
            if (depth > peakDepth) {
              peakDepth = depth;
              peakK = k;
              const shape = local.frames[a]![k]!.shapes[pair.shape]!;
              const probePos = evaluation.placed[a]![k]!.probes[pair.probe]![0];
              const away: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
                probePos,
                shape.centre,
              );
              peakNormal =
                AutoMovieEngineVector3.length(away) > 1e-6
                  ? AutoMovieEngineVector3.normalize(away)
                  : undefined;
            }
          }
        }
      }
      if (peakDepth <= 0) continue;

      const pad: number = p1 - p0 >= 4 ? 2 : 1;
      const kApex: number = Math.max(p0 + pad, Math.min(p1 - pad, peakK));
      const q0: readonly number[] = seed[a]![p0]!;
      const q1: readonly number[] = seed[a]![p1]!;
      const qRef: readonly number[] = seed[a]![kApex]!;
      const frameApex: IAutoMovieMotionHumanArmGeometry.IFrame = local.frames[a]![kApex]!;
      const startPose = resolveOf(local.frames[a]![p0]!)(q0);
      const endPose = resolveOf(local.frames[a]![p1]!)(q1);
      const apexPose = resolveOf(frameApex)(qRef);

      const chordRaw: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        endPose.wrist,
        startPose.wrist,
      );
      const chordLen: number = AutoMovieEngineVector3.length(chordRaw);
      const chord: IAutoMovieVector3 =
        chordLen > 1e-6
          ? AutoMovieEngineVector3.scale(chordRaw, 1 / chordLen)
          : { x: 0, y: 0, z: 1 };

      const projectPerp = (v: IAutoMovieVector3): IAutoMovieVector3 | undefined => {
        const proj: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          v,
          AutoMovieEngineVector3.scale(chord, AutoMovieEngineVector3.dot(v, chord)),
        );
        return AutoMovieEngineVector3.length(proj) > 1e-6
          ? AutoMovieEngineVector3.normalize(proj)
          : undefined;
      };

      let lat: IAutoMovieVector3 | undefined =
        peakNormal !== undefined ? projectPerp(peakNormal) : undefined;
      const bodyOutRaw: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        frameApex.parent.rotation,
        { x: sideSign, y: 0, z: 0 },
      );
      const outward: IAutoMovieVector3 =
        projectPerp(bodyOutRaw) ??
        (AutoMovieEngineVector3.length(bodyOutRaw) > 1e-6
          ? AutoMovieEngineVector3.normalize(bodyOutRaw)
          : { x: sideSign, y: 0, z: 0 });
      if (lat === undefined) lat = outward;

      let upDir: IAutoMovieVector3 = AutoMovieEngineVector3.cross(chord, lat);
      upDir =
        AutoMovieEngineVector3.length(upDir) > 1e-6
          ? AutoMovieEngineVector3.normalize(upDir)
          : UP;
      if (AutoMovieEngineVector3.dot(upDir, UP) < 0)
        upDir = AutoMovieEngineVector3.scale(upDir, -1);

      const lift: number = Math.min(0.3, peakDepth + 0.14);
      const diag: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.add(lat, upDir),
      );
      const outUp: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.add(outward, AutoMovieEngineVector3.scale(upDir, 0.35)),
      );
      const outRetract: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.subtract(
            outward,
            AutoMovieEngineVector3.scale(chord, 0.45),
          ),
          AutoMovieEngineVector3.scale(upDir, 0.3),
        ),
      );
      const offsets: readonly IAutoMovieVector3[] = [
        AutoMovieEngineVector3.scale(lat, lift),
        AutoMovieEngineVector3.scale(diag, lift),
        AutoMovieEngineVector3.scale(outUp, lift),
        AutoMovieEngineVector3.scale(upDir, lift),
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(lat, -lift),
          AutoMovieEngineVector3.scale(upDir, 0.08),
        ),
        AutoMovieEngineVector3.scale(outward, lift),
        AutoMovieEngineVector3.scale(outRetract, lift),
      ];

      const t0: number = local.times[p0]!;
      const tApex: number = local.times[kApex]!;
      const t1: number = local.times[p1]!;
      const uApex: number = Math.max(
        0.1,
        Math.min(0.9, (tApex - t0) / Math.max(1e-9, t1 - t0)),
      );
      const apexBase: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
        startPose.wrist,
        endPose.wrist,
      )(uApex);
      const handApex: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(
        startPose.hand,
        endPose.hand,
      )(uApex);
      const backRot: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        frameApex.parent.rotation,
      );
      const handLocal: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        backRot,
        handApex,
      );
      const swivelFrame: IHumanArmSwivelKeyFrame = keyOf(kApex);
      const placeApex = placeOf(frameApex);
      const deepestApex = humanArmTrajectoryPairsPrepareDeepest(local, a, 0)(kApex);
      const flexRef: number = q0[3]! + (q1[3]! - q0[3]!) * uApex;

      for (let cIdx: number = 0; cIdx < offsets.length; ++cIdx) {
        let target: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          apexBase,
          offsets[cIdx]!,
        );
        const fromShoulder: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          target,
          apexPose.shoulder,
        );
        const dist: number = AutoMovieEngineVector3.length(fromShoulder);
        if (dist > maxReach && dist > 1e-6) {
          target = AutoMovieEngineVector3.add(
            apexPose.shoulder,
            AutoMovieEngineVector3.scale(fromShoulder, maxReach / dist),
          );
        }
        const wristLocal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          backRot,
          AutoMovieEngineVector3.subtract(target, frameApex.parent.position),
        );
        let bestQ: number[] | undefined;
        let bestShort: number = Infinity;
        for (const sw of SWIVEL_SAMPLES) {
          const q: number[] | undefined = swivelFrame.place(
            { wrist: wristLocal, hand: handLocal, swivel: sw, flexion: flexRef },
            qRef,
          );
          if (q === undefined) continue;
          const placed = placeApex(q);
          let worst: number = 0;
          for (const pair of deepestApex(placed))
            if (!pair.rested && pair.short > worst) worst = pair.short;
          if (worst < bestShort) {
            bestShort = worst;
            bestQ = q;
            if (worst <= 0) break;
          }
        }
        if (bestQ === undefined) continue;
        changed[cIdx] = true;
        const armOut: number[][] = candidates[cIdx]![a]!;
        for (let k: number = p0 + 1; k < p1; ++k) {
          const tk: number = local.times[k]!;
          const firstHalf: boolean = k <= kApex;
          const u: number = firstHalf
            ? share((tk - t0) / Math.max(1e-9, tApex - t0))
            : share((tk - tApex) / Math.max(1e-9, t1 - tApex));
          const fromQ: readonly number[] = firstHalf ? q0 : bestQ;
          const toQ: readonly number[] = firstHalf ? bestQ : q1;
          armOut[k] = ranged(
            fromQ.map((v: number, d: number): number => v + u * (toQ[d]! - v)),
          );
        }
      }
    }
  }

  return candidates.filter((_: number[][][], i: number): boolean => changed[i]!);
}
