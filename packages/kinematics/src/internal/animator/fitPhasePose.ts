import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingPhasePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBaseKey } from "../least-work/IBaseKey";
import type { IBaseUse } from "../least-work/IBaseUse";
import type { IMovingPlace } from "../least-work/IMovingPlace";
import type { IPlaceState } from "../least-work/IPlaceState";
import type { IRootAxes } from "../least-work/IRootAxes";
import { listLedCoordinates } from "../rig-asking/listLedCoordinates";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { stagedFinding } from "../staged-motion/stagedFinding";
import { sweepFrames } from "../tree-sweep/sweepFrames";
import { softminCeiling } from "./softminCeiling";
import { solveTwoBoneIK } from "./solveTwoBoneIK";

type ResolvedPhasePose = AutoMovieResolvedNumbers<IAutoMovieStagingPhasePose.ILowered>;
type ResolvedKey = AutoMovieResolvedNumbers<IAutoMovieStagingPhasePose.ILoweredKey>;

const RAD: number = Math.PI / 180;
const ZERO_VEC: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY_ROT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const UNMOVED: IAutoMovieRigidTransform = { position: ZERO_VEC, rotation: IDENTITY_ROT };
const EMPTY_RATES: ReadonlyMap<number, number> = new Map();

function composeTf(
  a: IAutoMovieRigidTransform,
  b: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const aq: IAutoMovieQuaternion = a.rotation;
  const bq: IAutoMovieQuaternion = b.rotation;
  const bp: IAutoMovieVector3 = b.position;
  const tx: number = 2 * (aq.y * bp.z - aq.z * bp.y);
  const ty: number = 2 * (aq.z * bp.x - aq.x * bp.z);
  const tz: number = 2 * (aq.x * bp.y - aq.y * bp.x);
  return {
    position: {
      x: a.position.x + bp.x + aq.w * tx + aq.y * tz - aq.z * ty,
      y: a.position.y + bp.y + aq.w * ty + aq.z * tx - aq.x * tz,
      z: a.position.z + bp.z + aq.w * tz + aq.x * ty - aq.y * tx,
    },
    rotation: {
      x: aq.w * bq.x + aq.x * bq.w + aq.y * bq.z - aq.z * bq.y,
      y: aq.w * bq.y - aq.x * bq.z + aq.y * bq.w + aq.z * bq.x,
      z: aq.w * bq.z + aq.x * bq.y - aq.y * bq.x + aq.z * bq.w,
      w: aq.w * bq.w - aq.x * bq.x - aq.y * bq.y - aq.z * bq.z,
    },
  };
}

function transformPoint(
  a: IAutoMovieRigidTransform,
  p: IAutoMovieVector3,
): IAutoMovieVector3 {
  const aq: IAutoMovieQuaternion = a.rotation;
  const tx: number = 2 * (aq.y * p.z - aq.z * p.y);
  const ty: number = 2 * (aq.z * p.x - aq.x * p.z);
  const tz: number = 2 * (aq.x * p.y - aq.y * p.x);
  return {
    x: a.position.x + p.x + aq.w * tx + aq.y * tz - aq.z * ty,
    y: a.position.y + p.y + aq.w * ty + aq.z * tx - aq.x * tz,
    z: a.position.z + p.z + aq.w * tz + aq.x * ty - aq.y * tx,
  };
}

/**
 * Compile a lowered {@link IAutoMovieStagingPhasePose.ILowered} into standard root and
 * coordinate {@link IBaseUse} tracks against the body's resolved rig and optional moving
 * support frame.
 *
 * Uses closed-form analytic two-bone IK, smooth pelvis reach ceilings (`softminCeiling`),
 * support-frame pivot handovers (zero foot slip on stationary or moving decks), and
 * adaptive midpoint splitting when moving supports or swing arcs bend beyond tolerance.
 */
export function fitPhasePose(props: fitPhasePose.IProps): fitPhasePose.IResult {
  const {
    staging,
    body,
    order,
    name,
    interval,
    ramp,
    phasePose,
    keySeconds,
    axes,
    supportFrame,
    findings,
  } = props;
  const { rig, start } = staging.bodies[body]!;
  const distanceTolerance: number = staging.staging.tolerance.distance;
  // Exclude coupled follower coordinates (e.g. knee twistFollows) from IK-written tracks
  // so `layBody`'s `followCouplings` computes them from their leaders automatically.
  const coupledFollowers: ReadonlySet<number> = new Set(
    listLedCoordinates(rig).map(({ follower }) => follower),
  );

  // Build coordinate index lookup by (of, axis).
  const coordIndex = new Map<string, number>();
  for (let i: number = 0; i < rig.coordinates.length; ++i) {
    const c = rig.coordinates[i]!;
    coordIndex.set(coordKey(c.of, c.axis), i);
  }

  // Starting coordinate values and starting root transform in track axes,
  // continuing from any preceding base/phasePose on this body when present.
  const restValues: Float64Array = Float64Array.from(
    rig.coordinates,
    (c, idx) => props.incomingValues?.[idx] ?? start?.values[idx] ?? c.rest,
  );
  const startRoot: IAutoMovieRigidTransform =
    props.incomingRoot ??
    (axes !== null && typeof axes.start !== "string" ? axes.start.at : UNMOVED);

  // Resolve support frame reader A(t): stationary transform or moving frame.
  const readSupport = (second: number): IAutoMovieRigidTransform => {
    if (supportFrame === null) return startRoot;
    if ("read" in supportFrame) {
      const sample: IPlaceState | string = supportFrame.read(second, "right");
      return typeof sample === "string" ? startRoot : sample.at;
    }
    return supportFrame;
  };
  const supportStart: IAutoMovieRigidTransform = readSupport(interval.start);
  const invSupportStart: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(supportStart);
  const startInSupport: IAutoMovieRigidTransform = composeTf(
    invSupportStart,
    startRoot,
  );

  // Resolve articulated chains on the actual rig and measure their rest site locations in supportStart.
  const chains = new Map<string, solveTwoBoneIK.IResolvedChain>();
  const startFrames: Float64Array = sweepFrames(
    rig,
    { body, root: startRoot, values: restValues, velocity: null, rates: null },
    null,
    false,
    false,
  ).frames;
  const siteRestInSupport = new Map<string, IAutoMovieRigidTransform>();
  const hipOffsetInRoot = new Map<string, IAutoMovieVector3>();
  const invStartRoot: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(startRoot);

  for (let i: number = 0; i < phasePose.chains.length; ++i) {
    const spec = phasePose.chains[i]!;
    const resolved: solveTwoBoneIK.IResolvedChain | null = solveTwoBoneIK.resolveChain(rig, spec);
    if (resolved === null) {
      findings.push(
        stagedFinding("AutoMovieKinematicsBaseLaying.lay", {
          kind: "reference",
          value: `${spec.upper}/${spec.bend}/${spec.end}`,
          expected: "Declared link ids on the body rig",
          reason: `${name} references a chain (${spec.upper} -> ${spec.bend} -> ${spec.end}) not found on ${staging.bodies[body]!.id}.`,
          fix: "Name valid upper, bend and end links from the rig.",
        }),
      );
      continue;
    }
    chains.set(spec.upper, resolved);
    const upperPos: IAutoMovieVector3 = readPos(startFrames, resolved.upperLink);
    hipOffsetInRoot.set(spec.upper, transformPoint(invStartRoot, upperPos));
    const endStart: IAutoMovieRigidTransform = readFrame(startFrames, resolved.endLink);
    for (const [siteId, localTf] of resolved.sites) {
      const worldSite: IAutoMovieRigidTransform = composeTf(
        endStart,
        localTf,
      );
      siteRestInSupport.set(
        `${spec.upper}:${siteId}`,
        composeTf(invSupportStart, worldSite),
      );
    }
  }

  // Track each chain's planted station in support coordinates.
  const plantedStation = new Map<string, IAutoMovieVector3>();
  for (const chainId of chains.keys()) {
    const firstSite: string = phasePose.chains.find((c) => c.upper === chainId)!.sites[0]!;
    const restSite: IAutoMovieRigidTransform | undefined = siteRestInSupport.get(`${chainId}:${firstSite}`);
    if (restSite !== undefined) plantedStation.set(chainId, restSite.position);
  }

  // Collect ordered timeline entries: initial state at interval.start followed by expanded keys.
  interface ISampleSpec {
    readonly second: number;
    readonly beatDuration: number;
    readonly rootInSupport: IAutoMovieRigidTransform;
    readonly channels: readonly AutoMovieResolvedNumbers<IAutoMovieStagingPhasePose.IChannel>[];
    readonly targets: readonly IResolvedTarget[];
  }
  interface IResolvedTarget {
    readonly chain: string;
    readonly site: string;
    readonly mode: "plant" | "swing" | "reach";
    readonly localPos: IAutoMovieVector3;
    readonly pitchDeg: number;
    readonly rollDeg: number;
    readonly yawDeg: number;
  }

  // First pass: resolve each key's station coordinates and local root/site positions in supportStart frame.
  const specs: ISampleSpec[] = [];
  const startTargets: IResolvedTarget[] = [];
  for (const spec of phasePose.chains) {
    const firstSite: string = spec.sites[0]!;
    const restPos: IAutoMovieVector3 | undefined = plantedStation.get(spec.upper);
    if (restPos !== undefined) {
      startTargets.push({
        chain: spec.upper,
        site: firstSite,
        mode: "plant",
        localPos: restPos,
        pitchDeg: 0,
        rollDeg: 0,
        yawDeg: 0,
      });
    }
  }
  specs.push({
    second: interval.start,
    beatDuration: phasePose.keys[0]?.beatDuration ?? 1,
    rootInSupport: startInSupport,
    channels: [],
    targets: startTargets,
  });

  // Pre-compute next landing position per chain for smooth swing interpolation.
  const headingRot: IAutoMovieQuaternion = startInSupport.rotation;
  const shiftInHeading = (dx: number, dy: number, dz: number): IAutoMovieVector3 =>
    rotateVec(headingRot, { x: dx, y: dy, z: dz });
  const keyPositions: Map<string, IAutoMovieVector3>[] = phasePose.keys.map(() => new Map());
  for (let k: number = 0; k < phasePose.keys.length; ++k) {
    const key: ResolvedKey = phasePose.keys[k]!;
    if (key.targets === undefined) continue;
    for (const t of key.targets) {
      if (t.mode === "plant" || t.mode === "reach") {
        const restSite = siteRestInSupport.get(`${t.chain}:${t.site}`);
        const basePos: IAutoMovieVector3 = restSite?.position ?? ZERO_VEC;
        const advanceZ: number = t.progress === undefined
          ? 0
          : key.stationStart + t.progress * key.advanceUnit;
        const delta: IAutoMovieVector3 = shiftInHeading(
          t.offset?.x ?? 0,
          t.offset?.y ?? 0,
          advanceZ + (t.offset?.z ?? 0),
        );
        keyPositions[k]!.set(t.chain, AutoMovieGeometryVector3.add(basePos, delta));
      }
    }
  }

  for (let k: number = 0; k < phasePose.keys.length; ++k) {
    const second: number = keySeconds[k]!;
    if (second === Infinity || second < interval.start) continue;
    const key: ResolvedKey = phasePose.keys[k]!;
    const rootAdvanceZ: number = key.root?.progress === undefined
      ? 0
      : key.stationStart + key.root.progress * key.advanceUnit;
    const rootDelta: IAutoMovieVector3 = shiftInHeading(
      key.root?.offset?.x ?? 0,
      key.root?.offset?.y ?? 0,
      rootAdvanceZ + (key.root?.offset?.z ?? 0),
    );
    const rootPos: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      startInSupport.position,
      rootDelta,
    );
    const rootRotOffset: IAutoMovieQuaternion = eulerYXZ(
      (key.root?.yaw ?? 0) * RAD,
      (key.root?.pitch ?? 0) * RAD,
      (key.root?.roll ?? 0) * RAD,
    );
    const rootRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(startInSupport.rotation, rootRotOffset),
    );
    const targets: IResolvedTarget[] = [];
    if (key.targets !== undefined) {
      for (const t of key.targets) {
        const restSite = siteRestInSupport.get(`${t.chain}:${t.site}`);
        const basePos: IAutoMovieVector3 = restSite?.position ?? ZERO_VEC;
        let localPos: IAutoMovieVector3;
        if (t.mode === "plant") {
          const explicit = keyPositions[k]!.get(t.chain);
          localPos = t.progress !== undefined || t.offset !== undefined
            ? (explicit ?? basePos)
            : (plantedStation.get(t.chain) ?? basePos);
          plantedStation.set(t.chain, localPos);
        } else if (t.mode === "swing") {
          const fromPos: IAutoMovieVector3 = plantedStation.get(t.chain) ?? basePos;
          let toPos: IAutoMovieVector3 = fromPos;
          for (let j: number = k + 1; j < phasePose.keys.length; ++j) {
            const nextLand = keyPositions[j]!.get(t.chain);
            if (nextLand !== undefined) {
              toPos = nextLand;
              break;
            }
          }
          const frac: number = t.progress ?? 0.5;
          const liftDelta: IAutoMovieVector3 = shiftInHeading(
            t.offset?.x ?? 0,
            (t.lift ?? 0) + (t.offset?.y ?? 0),
            t.offset?.z ?? 0,
          );
          localPos = {
            x: fromPos.x + frac * (toPos.x - fromPos.x) + liftDelta.x,
            y: fromPos.y + frac * (toPos.y - fromPos.y) + liftDelta.y,
            z: fromPos.z + frac * (toPos.z - fromPos.z) + liftDelta.z,
          };
        } else {
          localPos = keyPositions[k]!.get(t.chain) ?? basePos;
        }
        targets.push({
          chain: t.chain,
          site: t.site,
          mode: t.mode,
          localPos,
          pitchDeg: t.pitch ?? 0,
          rollDeg: t.roll ?? 0,
          yawDeg: t.yaw ?? 0,
        });
      }
    }
    specs.push({
      second,
      beatDuration: key.beatDuration > 0 ? key.beatDuration : 1,
      rootInSupport: { position: rootPos, rotation: rootRot },
      channels: key.channels ?? [],
      targets,
    });
  }

  // Collect all coordinates written by chains once up front (channel coords added below).
  const allWrittenCoords = new Set<number>();
  for (const resolved of chains.values()) {
    markLinkCoords(rig, resolved.upperLink, allWrittenCoords, coupledFollowers);
    markLinkCoords(rig, resolved.bendLink, allWrittenCoords, coupledFollowers);
    markLinkCoords(rig, resolved.endLink, allWrittenCoords, coupledFollowers);
  }

  // Evaluate a pose at a spec (or interpolated midpoint between adjacent specs) in track axes.
  interface ISolvedSample {
    readonly second: number;
    readonly root: IAutoMovieRigidTransform;
    readonly values: Float64Array;
    readonly rates: ReadonlyMap<number, number>;
  }

  const reachesScratch: softminCeiling.IChainReach[] = [];
  const solveAt = (spec: ISampleSpec, prevValues: Float64Array): ISolvedSample => {
    const supportAt: IAutoMovieRigidTransform = readSupport(spec.second);
    const values: Float64Array = prevValues.slice();
    let rates: Map<number, number> | null = null;

    // Apply sparse channels first so upper-body / spine / arm / hip-yaw overrides are in place.
    for (let i: number = 0; i < spec.channels.length; ++i) {
      const ch = spec.channels[i]!;
      const idx: number | undefined = coordIndex.get(coordKey(ch.of, ch.axis ?? null));
      if (idx === undefined) continue;
      const c = rig.coordinates[idx]!;
      const raw: number = ch.relative ? restValues[idx]! + ch.value : ch.value;
      values[idx] = raw < c.least ? c.least : raw > c.most ? c.most : raw;
      allWrittenCoords.add(idx);
      if (ch.slope !== undefined) {
        if (rates === null) rates = new Map<number, number>();
        rates.set(idx, ch.slope / spec.beatDuration);
      }
    }

    // Place root in support frame at spec.second, applying softmin pelvis ceiling against chain targets.
    const desiredRootWorld: IAutoMovieRigidTransform = composeTf(
      supportAt,
      spec.rootInSupport,
    );
    reachesScratch.length = 0;
    const targetCount: number = spec.targets.length;
    const siteWorldPositions: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(targetCount);
    for (let i: number = 0; i < targetCount; ++i) {
      const t = spec.targets[i]!;
      const resolved = chains.get(t.chain);
      if (resolved === undefined) continue;
      const hipLocal: IAutoMovieVector3 = hipOffsetInRoot.get(t.chain) ?? ZERO_VEC;
      const hipWorldOffset: IAutoMovieVector3 = rotateVec(desiredRootWorld.rotation, hipLocal);
      const siteWorldPos: IAutoMovieVector3 = transformPoint(supportAt, t.localPos);
      siteWorldPositions[i] = siteWorldPos;
      const siteTf = resolved.sites.get(t.site);
      const ankleOffset: IAutoMovieVector3 = siteTf === undefined
        ? ZERO_VEC
        : rotateVec(desiredRootWorld.rotation, siteTf.position);
      reachesScratch.push({
        hipOffset: hipWorldOffset,
        target: AutoMovieGeometryVector3.subtract(siteWorldPos, ankleOffset),
        reach: resolved.upperLength + resolved.lowerLength,
      });
    }
    const cappedY: number = reachesScratch.length > 0
      ? softminCeiling(desiredRootWorld.position.y, reachesScratch, desiredRootWorld.position)
      : desiredRootWorld.position.y;
    const finalRootWorld: IAutoMovieRigidTransform = cappedY === desiredRootWorld.position.y
      ? desiredRootWorld
      : {
          position: {
            x: desiredRootWorld.position.x,
            y: cappedY,
            z: desiredRootWorld.position.z,
          },
          rotation: desiredRootWorld.rotation,
        };

    // Solve each chain analytically via closed-form 2-bone IK.
    for (let i: number = 0; i < targetCount; ++i) {
      const t = spec.targets[i]!;
      const resolved = chains.get(t.chain);
      if (resolved === undefined) continue;
      const siteWorldPos: IAutoMovieVector3 = siteWorldPositions[i]!;
      const restSiteRot: IAutoMovieQuaternion =
        siteRestInSupport.get(`${t.chain}:${t.site}`)?.rotation ?? startInSupport.rotation;
      let siteWorldRot: IAutoMovieQuaternion;
      if (t.yawDeg === 0 && t.pitchDeg === 0 && t.rollDeg === 0) {
        siteWorldRot = AutoMovieGeometryQuaternion.normalize(
          AutoMovieGeometryQuaternion.multiply(supportAt.rotation, restSiteRot),
        );
      } else {
        const siteRotLocal: IAutoMovieQuaternion = eulerYXZ(
          t.yawDeg * RAD,
          t.pitchDeg * RAD,
          t.rollDeg * RAD,
        );
        siteWorldRot = AutoMovieGeometryQuaternion.normalize(
          AutoMovieGeometryQuaternion.multiply(
            AutoMovieGeometryQuaternion.multiply(supportAt.rotation, siteRotLocal),
            restSiteRot,
          ),
        );
      }
      solveTwoBoneIK(rig, finalRootWorld, values, resolved, {
        site: t.site,
        position: siteWorldPos,
        rotation: siteWorldRot,
        skipVerify: true,
      });
    }

    return { second: spec.second, root: finalRootWorld, values, rates: rates ?? EMPTY_RATES };
  };

  // Solve at all authored keys. At spec 0 (interval.start), hold the body's exact
  // starting root and coordinates so a standing rest pose never jumps at t = start.
  const solved: ISolvedSample[] = [];
  let runningValues: Float64Array = restValues.slice();
  if (specs.length > 0) {
    solved.push({
      second: specs[0]!.second,
      root: startRoot,
      values: restValues.slice(),
      rates: EMPTY_RATES,
    });
  }
  for (let i: number = 1; i < specs.length; ++i) {
    const sample: ISolvedSample = solveAt(specs[i]!, runningValues);
    runningValues = sample.values;
    solved.push(sample);
  }

  // Adaptive midpoint refinement for planted-chain drift using cubic Hermite prediction
  // matching layTrack/keyedWay. Evaluates the cubic midpoint via fast chain FK first and
  // invokes solveAt only when planted site drift or moving-support curvature exceeds tolerance.
  const dense: ISolvedSample[] = [];
  const minDt: number = staging.staging.tolerance.time * 2;
  const cubicValsScratch: Float64Array = restValues.slice();
  const writtenCoordList: readonly number[] = Array.from(allWrittenCoords);
  const movingSupport: boolean = supportFrame !== null && "read" in supportFrame;
  const tolSq: number = distanceTolerance * distanceTolerance;
  interface IPlantedCheck {
    readonly resolved: solveTwoBoneIK.IResolvedChain;
    readonly siteTf: IAutoMovieRigidTransform | undefined;
    readonly localPos: IAutoMovieVector3;
  }
  const refineSpan = (
    prevSample: ISolvedSample | null,
    aSpec: ISampleSpec,
    aSample: ISolvedSample,
    bSpec: ISampleSpec,
    bSample: ISolvedSample,
    nextSample: ISolvedSample | null,
    depth: number,
  ): void => {
    const dt: number = bSpec.second - aSpec.second;
    if (depth >= 3 || dt <= minDt || chains.size === 0) return;
    const plantedChecks: IPlantedCheck[] = [];
    for (let i: number = 0; i < aSpec.targets.length; ++i) {
      const ta = aSpec.targets[i]!;
      if (ta.mode !== "plant") continue;
      for (let j: number = 0; j < bSpec.targets.length; ++j) {
        const tb = bSpec.targets[j]!;
        if (tb.chain === ta.chain && tb.mode === "plant") {
          const resolved = chains.get(ta.chain);
          if (resolved !== undefined) {
            plantedChecks.push({
              resolved,
              siteTf: resolved.sites.get(ta.site),
              localPos: ta.localPos,
            });
          }
          break;
        }
      }
    }
    if (plantedChecks.length === 0 && !movingSupport) return;
    const midSecond: number = 0.5 * (aSpec.second + bSpec.second);
    const supportMid: IAutoMovieRigidTransform = readSupport(midSecond);
    const dtPrev: number = prevSample !== null ? aSample.second - prevSample.second : 0;
    const dtNext: number = nextSample !== null ? nextSample.second - bSample.second : 0;
    const pPrev = prevSample?.root.position;
    const pNext = nextSample?.root.position;
    const cubicRootPos: IAutoMovieVector3 = {
      x: cubicMidpoint(dtPrev, pPrev?.x ?? aSample.root.position.x, aSample.root.position.x, dt, bSample.root.position.x, dtNext, pNext?.x ?? bSample.root.position.x, undefined, undefined),
      y: cubicMidpoint(dtPrev, pPrev?.y ?? aSample.root.position.y, aSample.root.position.y, dt, bSample.root.position.y, dtNext, pNext?.y ?? bSample.root.position.y, undefined, undefined),
      z: cubicMidpoint(dtPrev, pPrev?.z ?? aSample.root.position.z, aSample.root.position.z, dt, bSample.root.position.z, dtNext, pNext?.z ?? bSample.root.position.z, undefined, undefined),
    };
    let needSplit: boolean = false;
    if (movingSupport) {
      const linLocalPos: IAutoMovieVector3 = {
        x: 0.5 * (aSpec.rootInSupport.position.x + bSpec.rootInSupport.position.x),
        y: 0.5 * (aSpec.rootInSupport.position.y + bSpec.rootInSupport.position.y),
        z: 0.5 * (aSpec.rootInSupport.position.z + bSpec.rootInSupport.position.z),
      };
      const expectedRootPos: IAutoMovieVector3 = transformPoint(supportMid, linLocalPos);
      const dxR: number = cubicRootPos.x - expectedRootPos.x;
      const dyR: number = cubicRootPos.y - expectedRootPos.y;
      const dzR: number = cubicRootPos.z - expectedRootPos.z;
      if (dxR * dxR + dyR * dyR + dzR * dzR > tolSq) needSplit = true;
    }
    if (!needSplit && plantedChecks.length > 0) {
      const cubicRoot: IAutoMovieRigidTransform = {
        position: cubicRootPos,
        rotation: slerp(aSample.root.rotation, bSample.root.rotation, 0.5),
      };
      const prevVals: Float64Array | null = prevSample !== null ? prevSample.values : null;
      const nextVals: Float64Array | null = nextSample !== null ? nextSample.values : null;
      const aRates = aSample.rates;
      const bRates = bSample.rates;
      for (let k: number = 0; k < writtenCoordList.length; ++k) {
        const idx: number = writtenCoordList[k]!;
        const va: number = aSample.values[idx]!;
        const vb: number = bSample.values[idx]!;
        if (va === vb && (prevVals === null || prevVals[idx] === va) && (nextVals === null || nextVals[idx] === vb)) {
          cubicValsScratch[idx] = va;
        } else {
          cubicValsScratch[idx] = cubicMidpoint(
            dtPrev,
            prevVals !== null ? prevVals[idx]! : va,
            va,
            dt,
            vb,
            dtNext,
            nextVals !== null ? nextVals[idx]! : vb,
            aRates.size > 0 ? aRates.get(idx) : undefined,
            bRates.size > 0 ? bRates.get(idx) : undefined,
          );
        }
      }
      for (let i: number = 0; i < plantedChecks.length; ++i) {
        const check = plantedChecks[i]!;
        const endFrame: IAutoMovieRigidTransform = solveTwoBoneIK.evalChainEndFrame(
          rig,
          cubicRoot,
          cubicValsScratch,
          check.resolved.full,
        );
        const siteActual: IAutoMovieVector3 = check.siteTf === undefined
          ? endFrame.position
          : transformPoint(endFrame, check.siteTf.position);
        const siteTarget: IAutoMovieVector3 = transformPoint(supportMid, check.localPos);
        const dx: number = siteActual.x - siteTarget.x;
        const dy: number = siteActual.y - siteTarget.y;
        const dz: number = siteActual.z - siteTarget.z;
        if (dx * dx + dy * dy + dz * dz > tolSq) {
          needSplit = true;
          break;
        }
      }
    }
    if (needSplit) {
      const midSpec: ISampleSpec = interpolateSpec(aSpec, bSpec, 0.5, midSecond);
      const midSolved: ISolvedSample = solveAt(midSpec, aSample.values);
      refineSpan(prevSample, aSpec, aSample, midSpec, midSolved, bSample, depth + 1);
      dense.push(midSolved);
      refineSpan(aSample, midSpec, midSolved, bSpec, bSample, nextSample, depth + 1);
    }
  };
  for (let i: number = 0; i < solved.length; ++i) {
    dense.push(solved[i]!);
    if (i + 1 >= solved.length) break;
    refineSpan(
      i > 0 ? solved[i - 1]! : null,
      specs[i]!,
      solved[i]!,
      specs[i + 1]!,
      solved[i + 1]!,
      i + 2 < solved.length ? solved[i + 2]! : null,
      0,
    );
  }

  // Emit standard IBaseUse records for coordinates and root so layTrack/layRoot fold into cubics.
  const pace = { type: "keyed" as const };
  const placeKeys: IBaseKey[] = [];
  const attitudeKeys: IBaseKey[] = [];
  const coordKeys = new Map<number, IBaseKey[]>();
  for (const c of allWrittenCoords) coordKeys.set(c, []);

  for (let i: number = 0; i < dense.length; ++i) {
    const s: ISolvedSample = dense[i]!;
    if (phasePose.writesRoot) {
      placeKeys.push({
        second: s.second,
        value: [s.root.position.x, s.root.position.y, s.root.position.z],
        rate: null,
      });
      const q: number[] = [s.root.rotation.x, s.root.rotation.y, s.root.rotation.z, s.root.rotation.w];
      const prev: readonly number[] = attitudeKeys.at(-1)?.value ?? q;
      const sign: number = q[0]! * prev[0]! + q[1]! * prev[1]! + q[2]! * prev[2]! + q[3]! * prev[3]! < 0
        ? -1
        : 1;
      attitudeKeys.push({
        second: s.second,
        value: [sign * q[0]!, sign * q[1]!, sign * q[2]!, sign * q[3]!],
        rate: null,
      });
    }
    for (const c of allWrittenCoords) {
      const rate: number | undefined = s.rates.get(c);
      coordKeys.get(c)!.push({
        second: s.second,
        value: [s.values[c]!],
        rate: rate === undefined ? null : [rate],
      });
    }
  }

  const coordinateUses = new Map<number, IBaseUse>();
  for (const [c, keys] of coordKeys) {
    if (keys.length === 0) continue;
    coordinateUses.set(c, {
      name,
      order,
      interval,
      yields: false,
      ramp,
      pace,
      keys,
      in: null,
    });
  }

  const placeUse: IBaseUse | null = phasePose.writesRoot && placeKeys.length > 0
    ? { name, order, interval, yields: false, ramp, pace, keys: placeKeys, in: null }
    : null;
  const attitudeUse: IBaseUse | null = phasePose.writesRoot && attitudeKeys.length > 0
    ? { name, order, interval, yields: false, ramp, pace, keys: attitudeKeys, in: null }
    : null;

  return { coordinates: coordinateUses, place: placeUse, attitude: attitudeUse };
}

export namespace fitPhasePose {
  export interface IProps {
    readonly staging: IAutoMovieResolvedStaging;
    readonly body: number;
    readonly order: number;
    readonly name: string;
    readonly interval: IAutoMovieMotionInterval;
    readonly ramp: number;
    readonly phasePose: ResolvedPhasePose;
    readonly keySeconds: readonly number[];
    readonly axes: IRootAxes | null;
    readonly supportFrame: IAutoMovieRigidTransform | IMovingPlace | null;
    /** Incoming root transform at `interval.start` left by any prior base on this body. */
    readonly incomingRoot?: IAutoMovieRigidTransform;
    /** Incoming coordinate values at `interval.start` left by any prior base on this body. */
    readonly incomingValues?: Float64Array;
    readonly findings: StagedFinding[];
  }

  export interface IResult {
    readonly coordinates: ReadonlyMap<number, IBaseUse>;
    readonly place: IBaseUse | null;
    readonly attitude: IBaseUse | null;
  }
}

function interpolateSpec(
  a: {
    readonly second: number;
    readonly beatDuration: number;
    readonly rootInSupport: IAutoMovieRigidTransform;
    readonly channels: readonly AutoMovieResolvedNumbers<IAutoMovieStagingPhasePose.IChannel>[];
    readonly targets: readonly {
      readonly chain: string;
      readonly site: string;
      readonly mode: "plant" | "swing" | "reach";
      readonly localPos: IAutoMovieVector3;
      readonly pitchDeg: number;
      readonly rollDeg: number;
      readonly yawDeg: number;
    }[];
  },
  b: typeof a,
  u: number,
  second: number,
): typeof a {
  const pos: IAutoMovieVector3 = {
    x: a.rootInSupport.position.x + u * (b.rootInSupport.position.x - a.rootInSupport.position.x),
    y: a.rootInSupport.position.y + u * (b.rootInSupport.position.y - a.rootInSupport.position.y),
    z: a.rootInSupport.position.z + u * (b.rootInSupport.position.z - a.rootInSupport.position.z),
  };
  const rot: IAutoMovieQuaternion = slerp(a.rootInSupport.rotation, b.rootInSupport.rotation, u);
  const targets: {
    readonly chain: string;
    readonly site: string;
    readonly mode: "plant" | "swing" | "reach";
    readonly localPos: IAutoMovieVector3;
    readonly pitchDeg: number;
    readonly rollDeg: number;
    readonly yawDeg: number;
  }[] = [];
  for (let i: number = 0; i < a.targets.length; ++i) {
    const ta = a.targets[i]!;
    let tb: typeof ta | undefined = b.targets[i];
    if (tb === undefined || tb.chain !== ta.chain) {
      tb = undefined;
      for (let j: number = 0; j < b.targets.length; ++j) {
        if (b.targets[j]!.chain === ta.chain) {
          tb = b.targets[j]!;
          break;
        }
      }
    }
    if (tb === undefined) continue;
    if (ta.mode === "plant" && tb.mode === "plant") {
      targets.push({
        chain: ta.chain,
        site: ta.site,
        mode: ta.mode,
        localPos: ta.localPos,
        pitchDeg: ta.pitchDeg + u * (tb.pitchDeg - ta.pitchDeg),
        rollDeg: ta.rollDeg + u * (tb.rollDeg - ta.rollDeg),
        yawDeg: ta.yawDeg + u * (tb.yawDeg - ta.yawDeg),
      });
    } else {
      targets.push({
        chain: tb.chain,
        site: tb.site,
        mode: tb.mode,
        localPos: {
          x: ta.localPos.x + u * (tb.localPos.x - ta.localPos.x),
          y: ta.localPos.y + u * (tb.localPos.y - ta.localPos.y),
          z: ta.localPos.z + u * (tb.localPos.z - ta.localPos.z),
        },
        pitchDeg: ta.pitchDeg + u * (tb.pitchDeg - ta.pitchDeg),
        rollDeg: ta.rollDeg + u * (tb.rollDeg - ta.rollDeg),
        yawDeg: ta.yawDeg + u * (tb.yawDeg - ta.yawDeg),
      });
    }
  }
  return {
    second,
    beatDuration: b.beatDuration,
    rootInSupport: { position: pos, rotation: rot },
    channels: [],
    targets,
  };
}

function cubicMidpoint(
  dtPrev: number,
  vPrev: number,
  vA: number,
  dt: number,
  vB: number,
  dtNext: number,
  vNext: number,
  rateA: number | undefined,
  rateB: number | undefined,
): number {
  const sCur: number = (vB - vA) / dt;
  let mA: number;
  if (rateA !== undefined) {
    mA = rateA;
  } else if (dtPrev > 0) {
    const sPrev: number = (vA - vPrev) / dtPrev;
    if (sPrev * sCur <= 0) {
      mA = 0;
    } else {
      const avg: number = (sPrev * dt + sCur * dtPrev) / (dtPrev + dt);
      const cap: number = 3 * Math.min(Math.abs(sPrev), Math.abs(sCur));
      mA = avg > cap ? cap : avg < -cap ? -cap : avg;
    }
  } else {
    mA = 0;
  }
  let mB: number;
  if (rateB !== undefined) {
    mB = rateB;
  } else if (dtNext > 0) {
    const sNext: number = (vNext - vB) / dtNext;
    if (sCur * sNext <= 0) {
      mB = 0;
    } else {
      const avg: number = (sCur * dtNext + sNext * dt) / (dt + dtNext);
      const cap: number = 3 * Math.min(Math.abs(sCur), Math.abs(sNext));
      mB = avg > cap ? cap : avg < -cap ? -cap : avg;
    }
  } else {
    mB = 0;
  }
  return 0.5 * (vA + vB) + 0.125 * dt * (mA - mB);
}

function coordKey(of: string, axis: string | null): string {
  return axis === null ? of : `${of}\0${axis}`;
}

function markLinkCoords(
  rig: IAutoMovieResolvedRig,
  link: number,
  out: Set<number>,
  coupledFollowers: ReadonlySet<number>,
): void {
  const meta = rig.links[link]!;
  for (let i: number = 0; i < meta.count; ++i) {
    const coordIndex: number = meta.first + i;
    if (!coupledFollowers.has(coordIndex)) out.add(coordIndex);
  }
}

function readPos(frames: Float64Array, link: number): IAutoMovieVector3 {
  const o: number = 7 * link;
  return { x: frames[o]!, y: frames[o + 1]!, z: frames[o + 2]! };
}

function readFrame(frames: Float64Array, link: number): IAutoMovieRigidTransform {
  const o: number = 7 * link;
  return {
    position: { x: frames[o]!, y: frames[o + 1]!, z: frames[o + 2]! },
    rotation: { x: frames[o + 3]!, y: frames[o + 4]!, z: frames[o + 5]!, w: frames[o + 6]! },
  };
}

function eulerYXZ(yawRad: number, pitchRad: number, rollRad: number): IAutoMovieQuaternion {
  const cy: number = AutoMovieGeometryMath.cos(0.5 * yawRad);
  const sy: number = AutoMovieGeometryMath.sin(0.5 * yawRad);
  const cx: number = AutoMovieGeometryMath.cos(0.5 * pitchRad);
  const sx: number = AutoMovieGeometryMath.sin(0.5 * pitchRad);
  const cz: number = AutoMovieGeometryMath.cos(0.5 * rollRad);
  const sz: number = AutoMovieGeometryMath.sin(0.5 * rollRad);
  return AutoMovieGeometryQuaternion.normalize({
    x: cy * sx * cz + sy * cx * sz,
    y: sy * cx * cz - cy * sx * sz,
    z: cy * cx * sz - sy * sx * cz,
    w: cy * cx * cz + sy * sx * sz,
  });
}

function slerp(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion, u: number): IAutoMovieQuaternion {
  const dot: number = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
  const sign: number = dot < 0 ? -1 : 1;
  return AutoMovieGeometryQuaternion.normalize({
    x: a.x + u * (sign * b.x - a.x),
    y: a.y + u * (sign * b.y - a.y),
    z: a.z + u * (sign * b.z - a.z),
    w: a.w + u * (sign * b.w - a.w),
  });
}

function rotateVec(q: IAutoMovieQuaternion, v: IAutoMovieVector3): IAutoMovieVector3 {
  const tx: number = 2 * (q.y * v.z - q.z * v.y);
  const ty: number = 2 * (q.z * v.x - q.x * v.z);
  const tz: number = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + q.y * tz - q.z * ty,
    y: v.y + q.w * ty + q.z * tx - q.x * tz,
    z: v.z + q.w * tz + q.x * ty - q.y * tx,
  };
}
