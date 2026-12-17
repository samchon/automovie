import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
import { prepareEmbedded } from "../human-arm-trajectory-overlap/prepareEmbedded";
import { prepareDeepest as humanArmTrajectoryPairsPrepareDeepest } from "../human-arm-trajectory-pairs/prepareDeepest";
import type { IHumanArmSwivelKeyFrame } from "../kinematics/IHumanArmSwivelKeyFrame";
import { prepareHumanArmSwivelKey } from "../kinematics/prepareHumanArmSwivelKey";

const SWIVEL_DELTAS: readonly number[] = [0, -35, 35, -70, 70];

/**
 * Construct deterministic homotopy-distinct lateral, forward, downward, and
 * overhead Cartesian Bezier clearance-arc seeds across obstructed free
 * sub-intervals while keeping all constrained site waypoints pinned (TrajOpt
 * InitInfo::GIVEN_TRAJ, Schulman et al. 2014; MoveIt2 Cartesian interpolator).
 *
 * Parameter local: The local repair window context.
 * Parameter seed: The current trajectory coordinates on the local window.
 * Parameter evaluation: The evaluation of the failing trajectory on the local window.
 * Returns: Candidate window coordinate arrays ready for admission or SQP polish.
 */
export function* buildHumanArmClearanceArcSeeds(
  local: IHumanArmTrajectoryModelContext,
  seed: readonly (readonly number[])[][],
  evaluation: IEvaluation,
): Generator<number[][][], void> {
  if (local.still || local.n < 3) return;
  const pins: number[] = [0];
  for (let k: number = 1; k < local.n - 1; ++k) {
    if (local.sites.some((sites) => sites[k] !== undefined)) pins.push(k);
  }
  if (!local.open) pins.push(local.n - 1);
  if (pins.length < 2) return;

  const { share }: ReturnType<typeof AutoMovieCoreMotionSampling.prepareMinimumJerk> =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  // Each candidate uses the same offset index across all arms and spans.
  // Bind the stations once, then fill only the candidate being inspected.
  type Fill = (index: number, candidate: number[][][]) => boolean;
  const spans: Fill[] = [];
  let count: number = 0;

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
              const away: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
                sweep.start,
                shape.centre,
              );
              peakNormal =
                AutoMovieCoreVector3.length(away) > 1e-6
                  ? AutoMovieCoreVector3.normalize(away)
                  : undefined;
            }
          }
        }
        const pairs = evaluation.pairs[a]?.[k];
        if (k > p0 && k < p1 && pairs !== undefined) {
          for (const pair of pairs.deepest) {
            if (pair.rested) continue;
            const depth: number = pair.short / 1000;
            if (depth > peakDepth) {
              peakDepth = depth;
              peakK = k;
              const shape = local.frames[a]![k]!.shapes[pair.shape]!;
              const probePos = evaluation.placed[a]![k]!.probes[pair.probe]![0];
              const away: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
                probePos,
                shape.centre,
              );
              peakNormal =
                AutoMovieCoreVector3.length(away) > 1e-6
                  ? AutoMovieCoreVector3.normalize(away)
                  : undefined;
            }
          }
          for (const pair of pairs.embedded) {
            const depth: number = pair.short / 1000;
            if (pair.rested || depth <= peakDepth) continue;
            peakDepth = depth;
            peakK = k;
            // Solid contacts carry the arm's separation direction. For a
            // body corner, move the enclosing arm shape away from the corner.
            const away: IAutoMovieVector3 =
              pair.direction ??
              AutoMovieCoreVector3.subtract(pair.shape.centre, pair.point);
            peakNormal =
              AutoMovieCoreVector3.length(away) > 1e-6
                ? AutoMovieCoreVector3.normalize(away)
                : undefined;
          }
        }
      }
      if (peakDepth <= 0) continue;

      // Keep the arc apex in the middle third of the span so the detour has
      // enough time on both halves to clear the obstacle within arm pace limits.
      const pad: number = Math.max(1, Math.floor((p1 - p0) / 3));
      const kApex: number = Math.max(p0 + pad, Math.min(p1 - pad, peakK));
      const q0: readonly number[] = seed[a]![p0]!;
      const q1: readonly number[] = seed[a]![p1]!;
      const frame0: IAutoMovieMotionHumanArmGeometry.IFrame = local.frames[a]![p0]!;
      const frame1: IAutoMovieMotionHumanArmGeometry.IFrame = local.frames[a]![p1]!;
      const frameApex: IAutoMovieMotionHumanArmGeometry.IFrame = local.frames[a]![kApex]!;
      const startPose = resolveOf(frame0)(q0);
      const endPose = resolveOf(frame1)(q1);

      // Express endpoints and homotopy arcs in the arm parent's local frame so
      // clearance arcs ride cleanly with translating and turning torsos (mounts,
      // crouches, turns) while remaining identical to world arcs on static bases.
      const invRot0: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
        frame0.parent.rotation,
      );
      const invRot1: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
        frame1.parent.rotation,
      );
      const invRotApex: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
        frameApex.parent.rotation,
      );
      const startLocalWrist: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        invRot0,
        AutoMovieCoreVector3.subtract(startPose.wrist, frame0.parent.position),
      );
      const endLocalWrist: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        invRot1,
        AutoMovieCoreVector3.subtract(endPose.wrist, frame1.parent.position),
      );
      const startLocalHand: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        invRot0,
        startPose.hand,
      );
      const endLocalHand: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        invRot1,
        endPose.hand,
      );
      // The torso can turn between the collision and the clamped arc apex.
      const peakLocalNormal: IAutoMovieVector3 | undefined =
        peakNormal === undefined
          ? undefined
          : AutoMovieCoreQuaternion.rotateVector(
              peakK === kApex
                ? invRotApex
                : AutoMovieCoreQuaternion.inverse(
                    local.frames[a]![peakK]!.parent.rotation,
                  ),
              peakNormal,
            );
      const localUpRaw: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        invRotApex,
        UP,
      );
      const localUp: IAutoMovieVector3 =
        AutoMovieCoreVector3.length(localUpRaw) > 1e-6
          ? AutoMovieCoreVector3.normalize(localUpRaw)
          : UP;

      const chordRaw: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        endLocalWrist,
        startLocalWrist,
      );
      const chordLen: number = AutoMovieCoreVector3.length(chordRaw);
      const chord: IAutoMovieVector3 =
        chordLen > 1e-6
          ? AutoMovieCoreVector3.scale(chordRaw, 1 / chordLen)
          : { x: 0, y: 0, z: 1 };

      const projectPerp = (
        v: IAutoMovieVector3,
      ): IAutoMovieVector3 | undefined => {
        const proj: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
          v,
          AutoMovieCoreVector3.scale(chord, AutoMovieCoreVector3.dot(v, chord)),
        );
        return AutoMovieCoreVector3.length(proj) > 1e-6
          ? AutoMovieCoreVector3.normalize(proj)
          : undefined;
      };

      let lat: IAutoMovieVector3 | undefined =
        peakLocalNormal !== undefined
          ? projectPerp(peakLocalNormal)
          : undefined;
      const bodyOutRaw: IAutoMovieVector3 = { x: sideSign, y: 0, z: 0 };
      const outward: IAutoMovieVector3 = projectPerp(bodyOutRaw) ?? bodyOutRaw;
      if (lat === undefined) lat = outward;

      let upDir: IAutoMovieVector3 = AutoMovieCoreVector3.cross(chord, lat);
      upDir =
        AutoMovieCoreVector3.length(upDir) > 1e-6
          ? AutoMovieCoreVector3.normalize(upDir)
          : localUp;
      if (AutoMovieCoreVector3.dot(upDir, localUp) < 0)
        upDir = AutoMovieCoreVector3.scale(upDir, -1);

      const lift: number = Math.min(0.32, peakDepth + 0.14);
      const wideLift: number = Math.min(0.45, peakDepth + 0.28);
      const diag: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.add(lat, upDir),
      );
      const outUp: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.add(
          outward,
          AutoMovieCoreVector3.scale(upDir, 0.35),
        ),
      );
      const bodyFwd: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
      const bodyBack: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
      const outForward: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.add(
          outward,
          AutoMovieCoreVector3.scale(bodyFwd, 0.65),
        ),
      );
      const downForward: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.scale(upDir, -1),
          AutoMovieCoreVector3.scale(bodyFwd, 0.65),
        ),
      );
      const upForward: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.add(
          upDir,
          AutoMovieCoreVector3.scale(bodyFwd, 0.65),
        ),
      );
      const outDown: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.add(
          outward,
          AutoMovieCoreVector3.scale(upDir, -0.65),
        ),
      );
      const outBack: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.add(
          outward,
          AutoMovieCoreVector3.scale(bodyBack, 0.65),
        ),
      );
      const downBack: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.add(
          bodyBack,
          AutoMovieCoreVector3.scale(upDir, -0.85),
        ),
      );
      const inward: IAutoMovieVector3 = AutoMovieCoreVector3.scale(outward, -1);
      const inUp: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.add(
          inward,
          AutoMovieCoreVector3.scale(upDir, 0.65),
        ),
      );
      const inDown: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.add(
          inward,
          AutoMovieCoreVector3.scale(upDir, -0.65),
        ),
      );
      const inBack: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.add(
          inward,
          AutoMovieCoreVector3.scale(bodyBack, 0.55),
        ),
      );
      // For a quadratic Bezier W(u) = (1-u)^2 W0 + 2(1-u)u Wctrl + u^2 W1,
      // the midpoint displacement is W(0.5) - midBase = 0.5 * (Wctrl - midBase),
      // so scale each target midpoint displacement by 2 to place the arc apex.
      const offsets: readonly IAutoMovieVector3[] = [
        AutoMovieCoreVector3.scale(lat, 2 * lift),
        AutoMovieCoreVector3.scale(diag, 2 * lift),
        AutoMovieCoreVector3.scale(outUp, 2 * wideLift),
        AutoMovieCoreVector3.scale(outForward, 2 * lift),
        AutoMovieCoreVector3.scale(downForward, 2 * wideLift),
        AutoMovieCoreVector3.scale(inward, 2 * wideLift),
        AutoMovieCoreVector3.scale(inUp, 2 * wideLift),
        AutoMovieCoreVector3.scale(inDown, 2 * wideLift),
        AutoMovieCoreVector3.scale(inBack, 2 * lift),
        AutoMovieCoreVector3.scale(upForward, 2 * wideLift),
        AutoMovieCoreVector3.scale(outDown, 2 * wideLift),
        AutoMovieCoreVector3.scale(outBack, 2 * lift),
        AutoMovieCoreVector3.scale(downBack, 2 * lift),
        AutoMovieCoreVector3.scale(outward, 2 * wideLift),
      ];

      const t0: number = local.times[p0]!;
      const t1: number = local.times[p1]!;
      const spanDt: number = Math.max(1e-9, t1 - t0);
      const midBase: IAutoMovieVector3 = AutoMovieCoreVector3.prepareLerp(
        startLocalWrist,
        endLocalWrist,
      )(0.5);
      const handSlerp = AutoMovieCoreQuaternion.prepareSlerp(
        startLocalHand,
        endLocalHand,
      );
      const startSwivel: number = keyOf(p0).read(q0)?.swivel ?? 0;
      const endSwivel: number = keyOf(p1).read(q1)?.swivel ?? 0;
      const localShoulder: IAutoMovieVector3 = setup.rest.upper.translation;

      // Precompute per-station frame data once across all candidate arcs.
      const stations: {
        readonly k: number;
        readonly u: number;
        readonly sinU: number;
        readonly handLocal: IAutoMovieQuaternion;
        readonly swivelFrame: IHumanArmSwivelKeyFrame;
        readonly flexRef: number;
        readonly nominalSwivel: number;
      }[] = [];
      for (let k: number = p0 + 1; k < p1; ++k) {
        const u: number = share((local.times[k]! - t0) / spanDt);
        stations.push({
          k,
          u,
          sinU: Math.sin(Math.PI * u),
          handLocal: handSlerp(u),
          swivelFrame: keyOf(k),
          flexRef: q0[3]! + (q1[3]! - q0[3]!) * u,
          nominalSwivel: startSwivel + (endSwivel - startSwivel) * u,
        });
      }
      const probeIndices: readonly number[] =
        stations.length <= 3
          ? stations.map((_, idx: number): number => idx)
          : [
              Math.floor(stations.length * 0.25),
              Math.floor(stations.length * 0.5),
              Math.floor(stations.length * 0.75),
            ];
      // Only the quartile probes rank swivel choices. Preparing the whole
      // obstacle table per interior station was quadratic in path length.
      const probeKeys: number[] = probeIndices.map(
        (index: number): number => stations[index]!.k,
      );
      const deepest: ReturnType<typeof humanArmTrajectoryPairsPrepareDeepest> =
        humanArmTrajectoryPairsPrepareDeepest(local, a, 0, probeKeys);
      const embedded: ReturnType<typeof prepareEmbedded> = prepareEmbedded(
        local,
        a,
        0,
        probeKeys,
      );
      const penetration = probeKeys.map(
        (k: number): ((q: number[], best: number) => number) => {
          const place: ReturnType<typeof placeOf> = placeOf(local.frames[a]![k]!);
          const read: ReturnType<typeof deepest> = deepest(k);
          const reverse: ReturnType<typeof embedded> = embedded(k);
          return (q: number[], best: number): number => {
            const placed: IAutoMovieMotionHumanArmGeometry.IPlaced = place(q);
            let worst: number = 0;
            for (const pair of read(placed))
              if (!pair.rested && pair.short > worst) worst = pair.short;
            if (worst >= best) return worst;
            for (const pair of reverse(placed))
              if (!pair.rested && pair.short > worst) worst = pair.short;
            return worst;
          };
        },
      );
      const wristLocalAt = (
        st: typeof stations[number],
        wCtrl: IAutoMovieVector3,
      ): IAutoMovieVector3 => {
        const oma: number = 1 - st.u;
        const target: IAutoMovieVector3 = {
          x:
            oma * oma * startLocalWrist.x +
            2 * oma * st.u * wCtrl.x +
            st.u * st.u * endLocalWrist.x,
          y:
            oma * oma * startLocalWrist.y +
            2 * oma * st.u * wCtrl.y +
            st.u * st.u * endLocalWrist.y,
          z:
            oma * oma * startLocalWrist.z +
            2 * oma * st.u * wCtrl.z +
            st.u * st.u * endLocalWrist.z,
        };
        const fromShoulder: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
          target,
          localShoulder,
        );
        const dist: number = AutoMovieCoreVector3.length(fromShoulder);
        if (dist > maxReach && dist > 1e-6) {
          return AutoMovieCoreVector3.add(
            localShoulder,
            AutoMovieCoreVector3.scale(fromShoulder, maxReach / dist),
          );
        }
        return target;
      };

      // Build each homotopy-distinct candidate by sampling analytic 2-bone
      // swivel IK along a quadratic Cartesian Bezier clearance arc
      // W(u) = (1-u)^2 W0 + 2(1-u)u Wctrl + u^2 W1 with a C^inf smooth
      // sin(pi*u) swivel modulation (MoveIt2 Cartesian interpolator + TrajOpt
      // InitInfo::GIVEN_TRAJ) so endpoints stay smooth and never spike pace.
      count = offsets.length;
      spans.push((cIdx: number, candidate: number[][][]): boolean => {
        const wCtrl: IAutoMovieVector3 = AutoMovieCoreVector3.add(
          midBase,
          offsets[cIdx]!,
        );
        // Pick one smooth global swivel delta from 3 interior quartile probes.
        let bestDelta: number = 0;
        let bestDeltaScore: number = Infinity;
        for (const delta of SWIVEL_DELTAS) {
          let worst: number = 0;
          let feasible: boolean = true;
          for (let i: number = 0; i < probeIndices.length; ++i) {
            const st: typeof stations[number] = stations[probeIndices[i]!]!;
            const q: number[] | undefined = st.swivelFrame.place(
              {
                wrist: wristLocalAt(st, wCtrl),
                hand: st.handLocal,
                swivel: st.nominalSwivel + delta * st.sinU,
                flexion: st.flexRef,
              },
              seed[a]![st.k]!,
            );
            if (q === undefined) {
              feasible = false;
              break;
            }
            worst = Math.max(worst, penetration[i]!(q, bestDeltaScore));
            // The maximum can only increase. A tie keeps the earlier delta.
            if (worst >= bestDeltaScore) break;
          }
          if (feasible && worst < bestDeltaScore) {
            bestDeltaScore = worst;
            bestDelta = delta;
            if (worst <= 0) break;
          }
        }
        const armOut: number[][] = candidate[a]!;
        let prevQ: readonly number[] = q0;
        let ok: boolean = true;
        for (const st of stations) {
          const wristLocal: IAutoMovieVector3 = wristLocalAt(st, wCtrl);
          const swTarget: number = st.nominalSwivel + bestDelta * st.sinU;
          let q: number[] | undefined = st.swivelFrame.place(
            {
              wrist: wristLocal,
              hand: st.handLocal,
              swivel: swTarget,
              flexion: st.flexRef,
            },
            prevQ,
          );
          if (q === undefined) {
            for (const nudge of [-15, 15, -30, 30]) {
              q = st.swivelFrame.place(
                {
                  wrist: wristLocal,
                  hand: st.handLocal,
                  swivel: swTarget + nudge,
                  flexion: st.flexRef,
                },
                prevQ,
              );
              if (q !== undefined) break;
            }
          }
          if (q === undefined) {
            ok = false;
            break;
          }
          const clamped: number[] = ranged(q);
          armOut[st.k] = clamped;
          prevQ = clamped;
        }
        return ok;
      });
    }
  }

  for (let index: number = 0; index < count; ++index) {
    const candidate: number[][][] = seed.map(
      (arm: readonly (readonly number[])[]): number[][] =>
        arm.map((q: readonly number[]): number[] => [...q]),
    );
    let changed: boolean = false;
    for (const fill of spans) if (fill(index, candidate)) changed = true;
    if (changed) yield candidate;
  }
}
