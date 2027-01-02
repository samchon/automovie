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
import { solveAimIK } from "./solveAimIK";
import { solveTwoBoneIK } from "./solveTwoBoneIK";
import { warpApproachCubic } from "./warpApproachCubic";

type ResolvedPhasePose = AutoMovieResolvedNumbers<IAutoMovieStagingPhasePose.ILowered>;
type ResolvedKey = AutoMovieResolvedNumbers<IAutoMovieStagingPhasePose.ILoweredKey>;

const RAD: number = Math.PI / 180;
const DEFAULT_PELVIS_ROLL_LIMIT_DEG: number = 8;
const DEFAULT_AIM_FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const DEFAULT_AIM_UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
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

  // Build coordinate index lookup by (of, axis) and link index lookup by id.
  const coordIndex = new Map<string, number>();
  for (let i: number = 0; i < rig.coordinates.length; ++i) {
    const c = rig.coordinates[i]!;
    coordIndex.set(coordKey(c.of, c.axis), i);
  }
  const linkIndexById = new Map<string, number>();
  for (let i: number = 0; i < rig.links.length; ++i) {
    linkIndexById.set(rig.links[i]!.id, i);
  }

  // Starting coordinate values and starting root transform in track axes,
  // continuing from any preceding base/phasePose on this body when present.
  const rigRestValues: Float64Array = Float64Array.from(
    rig.coordinates,
    (c, idx) => start?.values[idx] ?? c.rest,
  );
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
  const qScratch: Float64Array = new Float64Array(4);
  const startFrames: Float64Array = sweepFrames(
    rig,
    { body, root: startRoot, values: restValues, velocity: null, rates: null },
    null,
    false,
    false,
  ).frames;
  let resolveContext: solveTwoBoneIK.IResolveContext | undefined;
  if (phasePose.chains.length > 0) {
    const pureRestValues: Float64Array = Float64Array.from(rig.coordinates, ({ rest }) => rest);
    const sameAsStart: boolean =
      startRoot.position.x === 0 &&
      startRoot.position.y === 0 &&
      startRoot.position.z === 0 &&
      startRoot.rotation.x === 0 &&
      startRoot.rotation.y === 0 &&
      startRoot.rotation.z === 0 &&
      startRoot.rotation.w === 1 &&
      pureRestValues.every((v, idx) => Object.is(v, restValues[idx]));
    const restFrames: Float64Array = sameAsStart
      ? startFrames
      : sweepFrames(
          rig,
          { body: 0, root: UNMOVED, values: pureRestValues, velocity: null, rates: null },
          null,
          false,
          false,
        ).frames;
    resolveContext = {
      linkIndex: linkIndexById,
      coupledFollowers,
      restValues: pureRestValues,
      restFrames,
      qScratch,
    };
  }
  const siteRestByChain = new Map<string, Map<string, IAutoMovieRigidTransform>>();
  const sitePatchCorners = new Map<string, readonly IAutoMovieVector3[]>();
  const hipOffsetInRoot = new Map<string, IAutoMovieVector3>();
  const plantedStation = new Map<string, IAutoMovieVector3>();
  const invStartRoot: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(startRoot);

  const declaredSites = rig.rig.sites ?? [];
  for (let i: number = 0; i < declaredSites.length; ++i) {
    const ds = declaredSites[i]!;
    if (ds.surface?.type === "patch" && ds.surface.outline.length > 0) {
      sitePatchCorners.set(
        ds.id,
        ds.surface.outline.map(({ x, z }) => ({ x, y: 0, z })),
      );
    }
  }

  for (let i: number = 0; i < phasePose.chains.length; ++i) {
    const spec = phasePose.chains[i]!;
    const resolved: solveTwoBoneIK.IResolvedChain | null = solveTwoBoneIK.resolveChain(
      rig,
      spec,
      resolveContext,
    );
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
    let bySite: Map<string, IAutoMovieRigidTransform> | undefined = siteRestByChain.get(spec.upper);
    if (bySite === undefined) {
      bySite = new Map<string, IAutoMovieRigidTransform>();
      siteRestByChain.set(spec.upper, bySite);
    }
    for (const [siteId, localTf] of resolved.sites) {
      const worldSite: IAutoMovieRigidTransform = composeTf(
        endStart,
        localTf,
      );
      const inSupport: IAutoMovieRigidTransform = composeTf(invSupportStart, worldSite);
      bySite.set(siteId, inSupport);
    }
    const firstSite: string = spec.sites[0]!;
    const restSite: IAutoMovieRigidTransform | undefined = bySite.get(firstSite);
    if (restSite !== undefined) plantedStation.set(spec.upper, restSite.position);
  }

  // Collect ordered timeline entries: initial state at interval.start followed by expanded keys.
  interface IResolvedAim {
    readonly link: number;
    readonly target: IAutoMovieVector3;
    readonly forward: IAutoMovieVector3;
    readonly up: IAutoMovieVector3;
    readonly pole: IAutoMovieVector3;
    readonly offset: IAutoMovieVector3;
    readonly twistDeg: number;
    readonly weight: number;
  }
  interface ISampleSpec {
    readonly second: number;
    readonly beatDuration: number;
    readonly rootInSupport: IAutoMovieRigidTransform;
    readonly channels: readonly AutoMovieResolvedNumbers<IAutoMovieStagingPhasePose.IChannel>[];
    readonly targets: readonly IResolvedTarget[];
    readonly aims: readonly IResolvedAim[];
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

  // Resolve and validate all referenced Aim IK links up front.
  const aimedLinkIndices = new Set<number>();
  const missingAimLinks = new Set<string>();
  for (let k: number = 0; k < phasePose.keys.length; ++k) {
    const aims = phasePose.keys[k]!.aims;
    if (aims === undefined) continue;
    for (let a: number = 0; a < aims.length; ++a) {
      const linkId: string = aims[a]!.link;
      const li: number | undefined = linkIndexById.get(linkId);
      if (li === undefined) {
        if (!missingAimLinks.has(linkId)) {
          missingAimLinks.add(linkId);
          findings.push(
            stagedFinding("AutoMovieKinematicsBaseLaying.lay", {
              kind: "reference",
              value: linkId,
              expected: "A declared link id on the body rig",
              reason: `${name} references an aim link (${linkId}) not found on ${staging.bodies[body]!.id}.`,
              fix: "Name a valid link id from the rig.",
            }),
          );
        }
      } else {
        aimedLinkIndices.add(li);
      }
    }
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
    aims: [],
  });

  // Pre-compute next landing position per chain for smooth swing interpolation.
  const headingRot: IAutoMovieQuaternion = startInSupport.rotation;
  const shiftInHeading = (dx: number, dy: number, dz: number): IAutoMovieVector3 =>
    rotateVec(headingRot, { x: dx, y: dy, z: dz });
  const headingUp: IAutoMovieVector3 = rotateVec(headingRot, { x: 0, y: 1, z: 0 });
  let hasUnevenElevation: boolean = false;
  const keyPositions: Map<string, IAutoMovieVector3>[] = phasePose.keys.map(() => new Map());
  for (let k: number = 0; k < phasePose.keys.length; ++k) {
    const key: ResolvedKey = phasePose.keys[k]!;
    const elevStart: number = key.elevationStart ?? 0;
    const elevDelta: number = key.elevationDelta ?? 0;
    if (elevStart !== 0 || elevDelta !== 0) hasUnevenElevation = true;
    if (key.targets === undefined) continue;
    for (const t of key.targets) {
      if (t.elevation !== undefined && t.elevation !== 0) hasUnevenElevation = true;
      if (t.mode === "plant" || t.mode === "reach") {
        const restSite = siteRestByChain.get(t.chain)?.get(t.site);
        const basePos: IAutoMovieVector3 = restSite?.position ?? ZERO_VEC;
        const advanceZ: number = t.progress === undefined
          ? 0
          : key.stationStart + t.progress * key.advanceUnit;
        const elevY: number = t.elevation !== undefined
          ? t.elevation
          : t.progress !== undefined
            ? elevStart + t.progress * elevDelta
            : elevStart;
        const delta: IAutoMovieVector3 = shiftInHeading(
          t.offset?.x ?? 0,
          elevY + (t.offset?.y ?? 0),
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
    const elevStart: number = key.elevationStart ?? 0;
    const elevDelta: number = key.elevationDelta ?? 0;
    const rootAdvanceZ: number = key.root?.progress === undefined
      ? 0
      : key.stationStart + key.root.progress * key.advanceUnit;
    const rootElevY: number = key.root?.progress === undefined
      ? elevStart
      : elevStart + key.root.progress * elevDelta;
    const rootDelta: IAutoMovieVector3 = shiftInHeading(
      key.root?.offset?.x ?? 0,
      rootElevY + (key.root?.offset?.y ?? 0),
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
        const restSite = siteRestByChain.get(t.chain)?.get(t.site);
        const basePos: IAutoMovieVector3 = restSite?.position ?? ZERO_VEC;
        let localPos: IAutoMovieVector3;
        if (t.mode === "plant") {
          const explicit = keyPositions[k]!.get(t.chain);
          localPos = t.progress !== undefined || t.offset !== undefined || t.elevation !== undefined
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
          const chord: IAutoMovieVector3 = {
            x: fromPos.x + frac * (toPos.x - fromPos.x),
            y: fromPos.y + frac * (toPos.y - fromPos.y),
            z: fromPos.z + frac * (toPos.z - fromPos.z),
          };
          const hFrom: number = AutoMovieGeometryVector3.dot(fromPos, headingUp);
          const hTo: number = AutoMovieGeometryVector3.dot(toPos, headingUp);
          const hChord: number = AutoMovieGeometryVector3.dot(chord, headingUp);
          let extraUp: number = 0;
          if (t.elevation !== undefined) {
            extraUp = AutoMovieGeometryVector3.dot(basePos, headingUp) + t.elevation - hChord;
          } else if (Math.abs(hTo - hFrom) > 1e-9 && (t.lift ?? 0) > 0) {
            // Clear the higher foothold surface (e.g. stair nosing) by the full authored lift.
            extraUp = Math.max(hFrom, hTo) - hChord;
          }
          const liftDelta: IAutoMovieVector3 = shiftInHeading(
            t.offset?.x ?? 0,
            extraUp + (t.lift ?? 0) + (t.offset?.y ?? 0),
            t.offset?.z ?? 0,
          );
          localPos = {
            x: chord.x + liftDelta.x,
            y: chord.y + liftDelta.y,
            z: chord.z + liftDelta.z,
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
    const aims: IResolvedAim[] = [];
    if (key.aims !== undefined) {
      for (let a: number = 0; a < key.aims.length; ++a) {
        const raw = key.aims[a]!;
        const li: number | undefined = linkIndexById.get(raw.link);
        if (li === undefined) continue;
        aims.push({
          link: li,
          target: {
            x: raw.target.x ?? 0,
            y: raw.target.y ?? 0,
            z: raw.target.z ?? 0,
          },
          forward: raw.forward ?? DEFAULT_AIM_FORWARD,
          up: raw.up ?? DEFAULT_AIM_UP,
          pole: raw.pole ?? DEFAULT_AIM_UP,
          offset: {
            x: raw.offset?.x ?? 0,
            y: raw.offset?.y ?? 0,
            z: raw.offset?.z ?? 0,
          },
          twistDeg: raw.twist ?? 0,
          weight: raw.weight ?? 1,
        });
      }
    }
    specs.push({
      second,
      beatDuration: key.beatDuration > 0 ? key.beatDuration : 1,
      rootInSupport: { position: rootPos, rotation: rootRot },
      channels: key.channels ?? [],
      targets,
      aims,
    });
  }

  // Collect all coordinates written by chains and aims once up front (channel coords added below).
  const allWrittenCoords = new Set<number>();
  let maxChainRollLimitDeg: number = Infinity;
  for (const resolved of chains.values()) {
    markLinkCoords(rig, resolved.upperLink, allWrittenCoords, coupledFollowers);
    markLinkCoords(rig, resolved.bendLink, allWrittenCoords, coupledFollowers);
    markLinkCoords(rig, resolved.endLink, allWrittenCoords, coupledFollowers);
    const lim: number = chainLateralLimitDeg(rig, resolved.upperLink);
    if (lim < maxChainRollLimitDeg) maxChainRollLimitDeg = lim;
  }
  for (const li of aimedLinkIndices) {
    markLinkCoords(rig, li, allWrittenCoords, coupledFollowers);
  }

  // Evaluate a pose at a spec (or interpolated midpoint between adjacent specs) in track axes.
  interface ISolvedSample {
    readonly second: number;
    readonly root: IAutoMovieRigidTransform;
    readonly rootRate?: IAutoMovieVector3;
    readonly values: Float64Array;
    readonly rates: ReadonlyMap<number, number>;
  }

  const blendIn: number = phasePose.blendIn ?? 0;
  const blendOut: number = phasePose.blendOut ?? 0;
  const reachesScratch: softminCeiling.IChainReach[] = [];
  const firstSpanDuration: number =
    specs.length >= 2 && specs[1]!.second > specs[0]!.second
      ? specs[1]!.second - specs[0]!.second
      : 0;
  const entryEase = (second: number): number => {
    if (blendIn > 0 || firstSpanDuration <= 1e-9) return 1;
    const u: number = (second - interval.start) / firstSpanDuration;
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    return u * u * (3 - 2 * u);
  };
  const solveAt = (spec: ISampleSpec, prevValues: Float64Array): ISolvedSample => {
    const supportAt: IAutoMovieRigidTransform = readSupport(spec.second);
    const values: Float64Array = prevValues.slice();
    let rates: Map<number, number> | null = null;
    const ceilingEase: number = entryEase(spec.second);
    const effMargin: number = 0.008 * ceilingEase;
    const effRadius: number = 0.04 * ceilingEase;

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

    // Place root in support frame at spec.second, compute independent left/right chain
    // reach ceilings, smoothly distribute residual lateral reach difference into bounded
    // pelvis roll, and clamp pelvis height via softminCeiling before 2-bone leg IK.
    const desiredRootWorld: IAutoMovieRigidTransform = composeTf(
      supportAt,
      spec.rootInSupport,
    );
    const targetCount: number = spec.targets.length;
    const siteWorldPositions: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(targetCount);
    const resolvedTargets: (solveTwoBoneIK.IResolvedChain | undefined)[] = new Array(targetCount);
    let leftCap: number = 0;
    let leftXSum: number = 0;
    let leftCount: number = 0;
    let rightCap: number = 0;
    let rightXSum: number = 0;
    let rightCount: number = 0;
    let unrolledCappedY: number = desiredRootWorld.position.y;
    for (let i: number = 0; i < targetCount; ++i) {
      const t = spec.targets[i]!;
      const resolved = chains.get(t.chain);
      resolvedTargets[i] = resolved;
      if (resolved === undefined) continue;
      const hipLocal: IAutoMovieVector3 = hipOffsetInRoot.get(t.chain) ?? ZERO_VEC;
      const hipWorldOffset: IAutoMovieVector3 = rotateVec(desiredRootWorld.rotation, hipLocal);
      const siteWorldPos: IAutoMovieVector3 = transformPoint(supportAt, t.localPos);
      siteWorldPositions[i] = siteWorldPos;
      const siteTf = resolved.sites.get(t.site);
      const ankleOffset: IAutoMovieVector3 = siteTf === undefined
        ? ZERO_VEC
        : rotateVec(desiredRootWorld.rotation, siteTf.position);
      const capY: number = softminCeiling.chainCeiling(
        desiredRootWorld.position,
        {
          hipOffset: hipWorldOffset,
          target: {
            x: siteWorldPos.x - ankleOffset.x,
            y: siteWorldPos.y - ankleOffset.y,
            z: siteWorldPos.z - ankleOffset.z,
          },
          reach: resolved.upperLength + resolved.lowerLength,
        },
        effMargin,
      );
      unrolledCappedY = softminCeiling.softmin(unrolledCappedY, capY, effRadius);
      if (hipLocal.x > 1e-4) {
        leftCap = leftCount === 0 ? capY : softminCeiling.softmin(leftCap, capY, effRadius);
        leftXSum += hipLocal.x;
        ++leftCount;
      } else if (hipLocal.x < -1e-4) {
        rightCap = rightCount === 0 ? capY : softminCeiling.softmin(rightCap, capY, effRadius);
        rightXSum += hipLocal.x;
        ++rightCount;
      }
    }

    let rolledRootRot: IAutoMovieQuaternion = desiredRootWorld.rotation;
    if (leftCount > 0 && rightCount > 0) {
      const hipSpan: number = leftXSum / leftCount - rightXSum / rightCount;
      const minCap: number = leftCap < rightCap ? leftCap : rightCap;
      const requestedLimitDeg: number = phasePose.pelvisRollLimitDeg !== undefined
        ? phasePose.pelvisRollLimitDeg
        : (hasUnevenElevation || minCap < desiredRootWorld.position.y + 0.04
          ? DEFAULT_PELVIS_ROLL_LIMIT_DEG
          : 0);
      const effectiveLimitDeg: number = requestedLimitDeg < maxChainRollLimitDeg
        ? requestedLimitDeg
        : maxChainRollLimitDeg;
      // Only distribute *residual* reach-ceiling pressure (clamping each side's
      // ceiling smoothly against desiredY + headroom) so a lifted swing leg in
      // mid-air never whips pelvis roll sideways when passing the stance foot.
      const rollHeadroom: number = 0.06;
      const capRef: number = desiredRootWorld.position.y + rollHeadroom;
      const effLeftCap: number = softminCeiling.softmin(leftCap, capRef, rollHeadroom);
      const effRightCap: number = softminCeiling.softmin(rightCap, capRef, rollHeadroom);
      const rollRad: number =
        ceilingEase *
        softminCeiling.pelvisRollRad(effLeftCap, effRightCap, hipSpan, effectiveLimitDeg * RAD);
      if (rollRad !== 0) {
        rolledRootRot = AutoMovieGeometryQuaternion.normalize(
          AutoMovieGeometryQuaternion.multiply(desiredRootWorld.rotation, eulerYXZ(0, 0, rollRad)),
        );
      }
    }

    let cappedY: number;
    if (rolledRootRot === desiredRootWorld.rotation) {
      cappedY = unrolledCappedY;
    } else {
      reachesScratch.length = 0;
      for (let i: number = 0; i < targetCount; ++i) {
        const resolved = resolvedTargets[i];
        if (resolved === undefined) continue;
        const t = spec.targets[i]!;
        const hipLocal: IAutoMovieVector3 = hipOffsetInRoot.get(t.chain) ?? ZERO_VEC;
        const hipWorldOffset: IAutoMovieVector3 = rotateVec(rolledRootRot, hipLocal);
        const siteWorldPos: IAutoMovieVector3 = siteWorldPositions[i]!;
        const siteTf = resolved.sites.get(t.site);
        const ankleOffset: IAutoMovieVector3 = siteTf === undefined
          ? ZERO_VEC
          : rotateVec(rolledRootRot, siteTf.position);
        reachesScratch.push({
          hipOffset: hipWorldOffset,
          target: {
            x: siteWorldPos.x - ankleOffset.x,
            y: siteWorldPos.y - ankleOffset.y,
            z: siteWorldPos.z - ankleOffset.z,
          },
          reach: resolved.upperLength + resolved.lowerLength,
        });
      }
      cappedY = reachesScratch.length > 0
        ? softminCeiling(
            desiredRootWorld.position.y,
            reachesScratch,
            desiredRootWorld.position,
            effRadius,
            effMargin,
          )
        : desiredRootWorld.position.y;
    }
    const finalRootWorld: IAutoMovieRigidTransform =
      cappedY === desiredRootWorld.position.y && rolledRootRot === desiredRootWorld.rotation
        ? desiredRootWorld
        : {
            position: {
              x: desiredRootWorld.position.x,
              y: cappedY,
              z: desiredRootWorld.position.z,
            },
            rotation: rolledRootRot,
          };

    // Solve each chain analytically via closed-form 2-bone IK.
    for (let i: number = 0; i < targetCount; ++i) {
      const resolved = resolvedTargets[i];
      if (resolved === undefined) continue;
      const t = spec.targets[i]!;
      const siteWorldPos: IAutoMovieVector3 = siteWorldPositions[i]!;
      const restSiteRot: IAutoMovieQuaternion =
        siteRestByChain.get(t.chain)?.get(t.site)?.rotation ?? startInSupport.rotation;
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
        qScratch,
      });
    }

    // Solve optional offset Aim IK targets (head, gaze, tool links) in world coordinates
    // after root placement, pelvis roll, and limb IK so aim compensates automatically.
    for (let i: number = 0; i < spec.aims.length; ++i) {
      const aim = spec.aims[i]!;
      const targetWorld: IAutoMovieVector3 = transformPoint(supportAt, aim.target);
      const poleWorld: IAutoMovieVector3 = rotateVec(supportAt.rotation, aim.pole);
      solveAimIK(rig, finalRootWorld, values, {
        link: aim.link,
        target: targetWorld,
        forward: aim.forward,
        up: aim.up,
        poleVector: poleWorld,
        offset: aim.offset,
        twistRad: aim.twistDeg * RAD,
        weight: aim.weight,
        coupledFollowers,
        skipVerify: true,
      });
    }

    return { second: spec.second, root: finalRootWorld, values, rates: rates ?? EMPTY_RATES };
  };

  // Solve at all authored keys. Without blendIn, spec 0 holds the body's exact starting
  // root and coordinates so a standing rest pose never jumps at t = start. With blendIn > 0,
  // solve the unblended phasePose from neutral rig rest and inertialize any incoming offset.
  const solved: ISolvedSample[] = [];
  let runningValues: Float64Array = blendIn > 0 ? rigRestValues.slice() : restValues.slice();
  if (specs.length > 0) {
    if (blendIn > 0) {
      const baseStart: ISolvedSample = solveAt(specs[0]!, rigRestValues);
      runningValues = baseStart.values;
      solved.push(baseStart);
    } else {
      solved.push({
        second: specs[0]!.second,
        root: startRoot,
        values: restValues.slice(),
        rates: EMPTY_RATES,
      });
    }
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
  const plantedTolSq: number = 0.25 * tolSq;
  interface IPlantedCheck {
    readonly resolved: solveTwoBoneIK.IResolvedChain;
    readonly siteTf: IAutoMovieRigidTransform | undefined;
    readonly localPos: IAutoMovieVector3;
    readonly localRot: IAutoMovieQuaternion;
    readonly corners: readonly IAutoMovieVector3[] | undefined;
  }
  const refineSpan = (
    origA: ISampleSpec,
    origB: ISampleSpec,
    uA: number,
    uB: number,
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
            const restSiteRot: IAutoMovieQuaternion =
              siteRestByChain.get(ta.chain)?.get(ta.site)?.rotation ?? startInSupport.rotation;
            const midYaw: number = 0.5 * (ta.yawDeg + tb.yawDeg);
            const midPitch: number = 0.5 * (ta.pitchDeg + tb.pitchDeg);
            const midRoll: number = 0.5 * (ta.rollDeg + tb.rollDeg);
            const localRot: IAutoMovieQuaternion =
              midYaw === 0 && midPitch === 0 && midRoll === 0
                ? restSiteRot
                : AutoMovieGeometryQuaternion.normalize(
                    AutoMovieGeometryQuaternion.multiply(
                      eulerYXZ(midYaw * RAD, midPitch * RAD, midRoll * RAD),
                      restSiteRot,
                    ),
                  );
            plantedChecks.push({
              resolved,
              siteTf: resolved.sites.get(ta.site),
              localPos: ta.localPos,
              localRot,
              corners: sitePatchCorners.get(ta.site),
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
          qScratch,
        );
        const siteActualTf: IAutoMovieRigidTransform = check.siteTf === undefined
          ? endFrame
          : composeTf(endFrame, check.siteTf);
        const siteTargetTf: IAutoMovieRigidTransform = composeTf(supportMid, {
          position: check.localPos,
          rotation: check.localRot,
        });
        const dx: number = siteActualTf.position.x - siteTargetTf.position.x;
        const dy: number = siteActualTf.position.y - siteTargetTf.position.y;
        const dz: number = siteActualTf.position.z - siteTargetTf.position.z;
        if (dx * dx + dy * dy + dz * dz > plantedTolSq) {
          needSplit = true;
          break;
        }
        if (check.corners !== undefined) {
          for (let c: number = 0; c < check.corners.length; ++c) {
            const corner: IAutoMovieVector3 = check.corners[c]!;
            const actC: IAutoMovieVector3 = transformPoint(siteActualTf, corner);
            const tgtC: IAutoMovieVector3 = transformPoint(siteTargetTf, corner);
            const cdx: number = actC.x - tgtC.x;
            const cdy: number = actC.y - tgtC.y;
            const cdz: number = actC.z - tgtC.z;
            if (cdx * cdx + cdy * cdy + cdz * cdz > plantedTolSq) {
              needSplit = true;
              break;
            }
          }
          if (needSplit) break;
        }
      }
    }
    if (needSplit) {
      const uMid: number = 0.5 * (uA + uB);
      const midSpec: ISampleSpec = interpolateSpec(origA, origB, uMid, midSecond);
      const midSolved: ISolvedSample = solveAt(midSpec, aSample.values);
      refineSpan(origA, origB, uA, uMid, prevSample, aSpec, aSample, midSpec, midSolved, bSample, depth + 1);
      dense.push(midSolved);
      refineSpan(origA, origB, uMid, uB, aSample, midSpec, midSolved, bSpec, bSample, nextSample, depth + 1);
    }
  };
  for (let i: number = 0; i < solved.length; ++i) {
    dense.push(solved[i]!);
    if (i + 1 >= solved.length) break;
    refineSpan(
      specs[i]!,
      specs[i + 1]!,
      0,
      1,
      i > 0 ? solved[i - 1]! : null,
      specs[i]!,
      solved[i]!,
      specs[i + 1]!,
      solved[i + 1]!,
      i + 2 < solved.length ? solved[i + 2]! : null,
      0,
    );
  }

  // Apply optional UE 5.8 overshoot-free quintic inertialization on entry and/or release.
  let finalSamples: ISolvedSample[] = dense;
  if (blendIn > 0 && finalSamples.length >= 2) {
    finalSamples = applyQuinticBlendIn(
      finalSamples,
      rig,
      allWrittenCoords,
      restValues,
      startRoot,
      blendIn,
      minDt,
    );
  }
  if (blendOut > 0 && finalSamples.length >= 2) {
    finalSamples = applyQuinticBlendOut(
      finalSamples,
      rig,
      allWrittenCoords,
      phasePose.writesRoot,
      blendOut,
      minDt,
    );
  }

  // Emit standard IBaseUse records for coordinates and root so layTrack/layRoot fold into cubics.
  const pace = { type: "keyed" as const };
  const sampleCount: number = finalSamples.length;
  const writesRoot: boolean = phasePose.writesRoot && sampleCount > 0;
  const placeKeys: IBaseKey[] = writesRoot ? new Array<IBaseKey>(sampleCount) : [];
  const attitudeKeys: IBaseKey[] = writesRoot ? new Array<IBaseKey>(sampleCount) : [];
  const coordCount: number = writtenCoordList.length;
  const coordKeyArrays: IBaseKey[][] = new Array<IBaseKey[]>(coordCount);
  for (let k: number = 0; k < coordCount; ++k) {
    coordKeyArrays[k] = new Array<IBaseKey>(sampleCount);
  }

  let prevQx: number = 0;
  let prevQy: number = 0;
  let prevQz: number = 0;
  let prevQw: number = 1;
  for (let i: number = 0; i < sampleCount; ++i) {
    const s: ISolvedSample = finalSamples[i]!;
    const second: number = s.second;
    if (writesRoot) {
      const rp: IAutoMovieVector3 = s.root.position;
      const rr: IAutoMovieVector3 | undefined = s.rootRate;
      placeKeys[i] = {
        second,
        value: [rp.x, rp.y, rp.z],
        rate: rr === undefined ? null : [rr.x, rr.y, rr.z],
      };
      const rq: IAutoMovieQuaternion = s.root.rotation;
      const qx: number = rq.x;
      const qy: number = rq.y;
      const qz: number = rq.z;
      const qw: number = rq.w;
      const sign: number = i > 0 && qx * prevQx + qy * prevQy + qz * prevQz + qw * prevQw < 0
        ? -1
        : 1;
      const sx: number = sign * qx;
      const sy: number = sign * qy;
      const sz: number = sign * qz;
      const sw: number = sign * qw;
      prevQx = sx;
      prevQy = sy;
      prevQz = sz;
      prevQw = sw;
      attitudeKeys[i] = {
        second,
        value: [sx, sy, sz, sw],
        rate: null,
      };
    }
    const vals: Float64Array = s.values;
    const ratesMap: ReadonlyMap<number, number> = s.rates;
    const hasRates: boolean = ratesMap.size > 0;
    for (let k: number = 0; k < coordCount; ++k) {
      const c: number = writtenCoordList[k]!;
      const rate: number | undefined = hasRates ? ratesMap.get(c) : undefined;
      coordKeyArrays[k]![i] = {
        second,
        value: [vals[c]!],
        rate: rate === undefined ? null : [rate],
      };
    }
  }

  const coordinateUses = new Map<number, IBaseUse>();
  if (sampleCount > 0) {
    for (let k: number = 0; k < coordCount; ++k) {
      coordinateUses.set(writtenCoordList[k]!, {
        name,
        order,
        interval,
        yields: false,
        ramp,
        pace,
        keys: coordKeyArrays[k]!,
        in: null,
      });
    }
  }

  const placeUse: IBaseUse | null = writesRoot
    ? { name, order, interval, yields: false, ramp, pace, keys: placeKeys, in: null }
    : null;
  const attitudeUse: IBaseUse | null = writesRoot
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
    readonly aims: readonly {
      readonly link: number;
      readonly target: IAutoMovieVector3;
      readonly forward: IAutoMovieVector3;
      readonly up: IAutoMovieVector3;
      readonly pole: IAutoMovieVector3;
      readonly offset: IAutoMovieVector3;
      readonly twistDeg: number;
      readonly weight: number;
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
      // Smoothstep easing on non-planted swing/reach targets gives zero vertical
      // landing/liftoff velocity corners across adaptive midpoint splits.
      const su: number = u * u * (3 - 2 * u);
      targets.push({
        chain: tb.chain,
        site: tb.site,
        mode: tb.mode,
        localPos: {
          x: ta.localPos.x + su * (tb.localPos.x - ta.localPos.x),
          y: ta.localPos.y + su * (tb.localPos.y - ta.localPos.y),
          z: ta.localPos.z + su * (tb.localPos.z - ta.localPos.z),
        },
        pitchDeg: ta.pitchDeg + su * (tb.pitchDeg - ta.pitchDeg),
        rollDeg: ta.rollDeg + su * (tb.rollDeg - ta.rollDeg),
        yawDeg: ta.yawDeg + su * (tb.yawDeg - ta.yawDeg),
      });
    }
  }
  const aims: {
    readonly link: number;
    readonly target: IAutoMovieVector3;
    readonly forward: IAutoMovieVector3;
    readonly up: IAutoMovieVector3;
    readonly pole: IAutoMovieVector3;
    readonly offset: IAutoMovieVector3;
    readonly twistDeg: number;
    readonly weight: number;
  }[] = [];
  for (let i: number = 0; i < b.aims.length; ++i) {
    const ab = b.aims[i]!;
    let aa: typeof ab | undefined;
    for (let j: number = 0; j < a.aims.length; ++j) {
      if (a.aims[j]!.link === ab.link) {
        aa = a.aims[j]!;
        break;
      }
    }
    if (aa === undefined) {
      aims.push({ ...ab, weight: u * ab.weight });
    } else {
      aims.push({
        link: ab.link,
        target: {
          x: aa.target.x + u * (ab.target.x - aa.target.x),
          y: aa.target.y + u * (ab.target.y - aa.target.y),
          z: aa.target.z + u * (ab.target.z - aa.target.z),
        },
        forward: ab.forward,
        up: ab.up,
        pole: ab.pole,
        offset: {
          x: aa.offset.x + u * (ab.offset.x - aa.offset.x),
          y: aa.offset.y + u * (ab.offset.y - aa.offset.y),
          z: aa.offset.z + u * (ab.offset.z - aa.offset.z),
        },
        twistDeg: aa.twistDeg + u * (ab.twistDeg - aa.twistDeg),
        weight: aa.weight + u * (ab.weight - aa.weight),
      });
    }
  }
  return {
    second,
    beatDuration: b.beatDuration,
    rootInSupport: { position: pos, rotation: rot },
    channels: [],
    targets,
    aims,
  };
}

/** Infer the symmetric lateral roll limit in degrees admitted by an upper chain joint. */
function chainLateralLimitDeg(rig: IAutoMovieResolvedRig, upperLink: number): number {
  const meta = rig.links[upperLink];
  if (meta === undefined || meta.count === 0 || meta.joint < 0) return Infinity;
  const joint = rig.rig.joints?.[meta.joint];
  if (joint === undefined) return Infinity;
  if (joint.motion.type === "ball") {
    const c0 = rig.coordinates[meta.first]!;
    const c1 = rig.coordinates[meta.first + 1]!;
    return Math.min(
      Math.abs(c0.least),
      Math.abs(c0.most),
      Math.abs(c1.least),
      Math.abs(c1.most),
    );
  }
  let best: number = 0;
  for (let i: number = 0; i < joint.motion.axes.length; ++i) {
    const ax = joint.motion.axes[i]!;
    if (ax.motion !== "turn") continue;
    if (Math.abs(ax.direction.z) > 0.5) {
      const c = rig.coordinates[meta.first + i]!;
      const lim: number = Math.min(Math.abs(c.least), Math.abs(c.most));
      if (lim > best) best = lim;
    }
  }
  return best;
}

interface IBlendSample {
  readonly second: number;
  readonly root: IAutoMovieRigidTransform;
  readonly rootRate?: IAutoMovieVector3;
  readonly values: Float64Array;
  readonly rates: ReadonlyMap<number, number>;
}

/** Compute Fritsch-Carlson monotone Hermite value and derivative at `u in [0, 1]` on span `[a, b]`. */
function evalMonotoneHermite(
  dtPrev: number,
  vPrev: number,
  vA: number,
  dt: number,
  vB: number,
  dtNext: number,
  vNext: number,
  rateA: number | undefined,
  rateB: number | undefined,
  u: number,
): { readonly value: number; readonly rate: number } {
  if (dt <= 1e-12) return { value: vA, rate: 0 };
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
  const u2: number = u * u;
  const u3: number = u2 * u;
  const h00: number = 2 * u3 - 3 * u2 + 1;
  const h10: number = u3 - 2 * u2 + u;
  const h01: number = -2 * u3 + 3 * u2;
  const h11: number = u3 - u2;
  const dh00: number = 6 * u2 - 6 * u;
  const dh10: number = 3 * u2 - 4 * u + 1;
  const dh01: number = -6 * u2 + 6 * u;
  const dh11: number = 3 * u2 - 2 * u;
  return {
    value: h00 * vA + h10 * dt * mA + h01 * vB + h11 * dt * mB,
    rate: (dh00 * vA + dh01 * vB) / dt + dh10 * mA + dh11 * mB,
  };
}

/** Sample a sorted list of solved samples at an arbitrary interior time `t` using C1 monotone cubic Hermite interpolation matching `keyedWay`. */
function sampleTrajectoryAt(
  samples: readonly IBlendSample[],
  t: number,
  writtenCoords: ReadonlySet<number>,
): {
  readonly root: IAutoMovieRigidTransform;
  readonly rootRate: IAutoMovieVector3;
  readonly values: Float64Array;
  readonly rates: Map<number, number>;
} {
  let idx: number = 0;
  while (idx + 1 < samples.length - 1 && samples[idx + 1]!.second < t) ++idx;
  const prev: IBlendSample | null = idx > 0 ? samples[idx - 1]! : null;
  const a: IBlendSample = samples[idx]!;
  const b: IBlendSample = samples[Math.min(idx + 1, samples.length - 1)]!;
  const next: IBlendSample | null = idx + 2 < samples.length ? samples[idx + 2]! : null;
  const dt: number = b.second - a.second;
  const dtPrev: number = prev !== null ? a.second - prev.second : 0;
  const dtNext: number = next !== null ? next.second - b.second : 0;
  const u: number = dt > 1e-12 ? Math.max(0, Math.min(1, (t - a.second) / dt)) : 0;
  const rx = evalMonotoneHermite(
    dtPrev, prev?.root.position.x ?? a.root.position.x, a.root.position.x,
    dt, b.root.position.x, dtNext, next?.root.position.x ?? b.root.position.x,
    a.rootRate?.x, b.rootRate?.x, u,
  );
  const ry = evalMonotoneHermite(
    dtPrev, prev?.root.position.y ?? a.root.position.y, a.root.position.y,
    dt, b.root.position.y, dtNext, next?.root.position.y ?? b.root.position.y,
    a.rootRate?.y, b.rootRate?.y, u,
  );
  const rz = evalMonotoneHermite(
    dtPrev, prev?.root.position.z ?? a.root.position.z, a.root.position.z,
    dt, b.root.position.z, dtNext, next?.root.position.z ?? b.root.position.z,
    a.rootRate?.z, b.rootRate?.z, u,
  );
  const root: IAutoMovieRigidTransform = {
    position: { x: rx.value, y: ry.value, z: rz.value },
    rotation: slerp(a.root.rotation, b.root.rotation, u),
  };
  const rootRate: IAutoMovieVector3 = { x: rx.rate, y: ry.rate, z: rz.rate };
  const values: Float64Array = a.values.slice();
  const rates = new Map<number, number>();
  for (const c of writtenCoords) {
    const va: number = a.values[c]!;
    const vb: number = b.values[c]!;
    const ev = evalMonotoneHermite(
      dtPrev, prev !== null ? prev.values[c]! : va, va,
      dt, vb, dtNext, next !== null ? next.values[c]! : vb,
      a.rates.get(c), b.rates.get(c), u,
    );
    values[c] = ev.value;
    rates.set(c, ev.rate);
  }
  return { root, rootRate, values, rates };
}

/**
 * Apply UE 5.8 overshoot-free quintic inertialization at entry (`t0 .. t0 + blendIn`),
 * decaying any incoming coordinate or root offset smoothly into the unblended phasePose.
 */
function applyQuinticBlendIn(
  samples: readonly IBlendSample[],
  rig: IAutoMovieResolvedRig,
  writtenCoords: ReadonlySet<number>,
  incomingValues: Float64Array,
  incomingRoot: IAutoMovieRigidTransform,
  blendIn: number,
  minDt: number,
): IBlendSample[] {
  const first: IBlendSample = samples[0]!;
  const last: IBlendSample = samples[samples.length - 1]!;
  const t0: number = first.second;
  const dur: number = Math.min(blendIn, last.second - t0);
  if (dur <= minDt) return samples.slice();

  const coordPolys = new Map<number, warpApproachCubic.IInertializer>();
  for (const c of writtenCoords) {
    const x0: number = incomingValues[c]! - first.values[c]!;
    if (Math.abs(x0) > 1e-9) {
      coordPolys.set(c, warpApproachCubic.inertialize(x0, 0, dur));
    }
  }
  const rx0: number = incomingRoot.position.x - first.root.position.x;
  const ry0: number = incomingRoot.position.y - first.root.position.y;
  const rz0: number = incomingRoot.position.z - first.root.position.z;
  const hasRootOffset: boolean = Math.abs(rx0) > 1e-9 || Math.abs(ry0) > 1e-9 || Math.abs(rz0) > 1e-9;
  const rootPolys = hasRootOffset
    ? {
        x: warpApproachCubic.inertialize(rx0, 0, dur),
        y: warpApproachCubic.inertialize(ry0, 0, dur),
        z: warpApproachCubic.inertialize(rz0, 0, dur),
      }
    : null;
  if (coordPolys.size === 0 && rootPolys === null) return samples.slice();

  const tEndIn: number = t0 + dur;
  const knotTimes: number[] = [t0];
  for (const u of [0.25, 0.5, 0.75, 1.0]) knotTimes.push(t0 + u * dur);
  for (let i: number = 1; i < samples.length; ++i) {
    const sec: number = samples[i]!.second;
    if (sec < tEndIn - 1e-9) knotTimes.push(sec);
  }
  knotTimes.sort((a: number, b: number): number => a - b);
  const uniqueTimes: number[] = [];
  for (let i: number = 0; i < knotTimes.length; ++i) {
    const sec: number = knotTimes[i]!;
    if (uniqueTimes.length === 0 || sec - uniqueTimes[uniqueTimes.length - 1]! > 1e-9) {
      uniqueTimes.push(sec);
    }
  }

  const out: IBlendSample[] = [];
  for (let i: number = 0; i < uniqueTimes.length; ++i) {
    const sec: number = uniqueTimes[i]!;
    const tau: number = sec - t0;
    const base = sampleTrajectoryAt(samples, sec, writtenCoords);
    const values: Float64Array = base.values.slice();
    const rates = new Map<number, number>();
    for (const [c, poly] of coordPolys) {
      const { value: dx, rate: dr } = warpApproachCubic.evaluateInertializer(poly, tau);
      const coord = rig.coordinates[c]!;
      const raw: number = base.values[c]! + dx;
      const clamped: number = raw < coord.least ? coord.least : raw > coord.most ? coord.most : raw;
      values[c] = clamped;
      if (clamped === raw && tau > 1e-9 && tau < dur - 1e-9) {
        rates.set(c, (base.rates.get(c) ?? 0) + dr);
      }
    }
    let root: IAutoMovieRigidTransform = base.root;
    let rootRate: IAutoMovieVector3 | undefined;
    if (rootPolys !== null) {
      const ex = warpApproachCubic.evaluateInertializer(rootPolys.x, tau);
      const ey = warpApproachCubic.evaluateInertializer(rootPolys.y, tau);
      const ez = warpApproachCubic.evaluateInertializer(rootPolys.z, tau);
      root = {
        position: {
          x: base.root.position.x + ex.value,
          y: base.root.position.y + ey.value,
          z: base.root.position.z + ez.value,
        },
        rotation: base.root.rotation,
      };
      if (tau > 1e-9 && tau < dur - 1e-9) {
        rootRate = {
          x: base.rootRate.x + ex.rate,
          y: base.rootRate.y + ey.rate,
          z: base.rootRate.z + ez.rate,
        };
      }
    }
    out.push({
      second: sec,
      root,
      ...(rootRate !== undefined ? { rootRate } : {}),
      values,
      rates,
    });
  }
  for (let i: number = 0; i < samples.length; ++i) {
    if (samples[i]!.second > tEndIn + 1e-9) out.push(samples[i]!);
  }
  return out;
}

/**
 * Apply UE 5.8 overshoot-free quintic inertialization at release (`tEnd - blendOut .. tEnd`),
 * smoothly settling coordinates and root motion to exact target pose with zero exit velocity.
 */
function applyQuinticBlendOut(
  samples: readonly IBlendSample[],
  rig: IAutoMovieResolvedRig,
  writtenCoords: ReadonlySet<number>,
  writesRoot: boolean,
  blendOut: number,
  minDt: number,
): IBlendSample[] {
  const first: IBlendSample = samples[0]!;
  const last: IBlendSample = samples[samples.length - 1]!;
  const tEnd: number = last.second;
  const tRelease: number = Math.max(first.second, tEnd - blendOut);
  const durOut: number = tEnd - tRelease;
  if (durOut <= minDt) return samples.slice();

  const atRelease = sampleTrajectoryAt(samples, tRelease, writtenCoords);
  const coordPolys = new Map<number, warpApproachCubic.IInertializer>();
  for (const c of writtenCoords) {
    const x0: number = atRelease.values[c]! - last.values[c]!;
    const v0: number = atRelease.rates.get(c) ?? 0;
    if (Math.abs(x0) > 1e-9) {
      coordPolys.set(c, warpApproachCubic.inertialize(x0, v0, durOut));
    }
  }
  const rootPolys = writesRoot
    ? {
        x: warpApproachCubic.inertialize(atRelease.root.position.x - last.root.position.x, atRelease.rootRate.x, durOut),
        y: warpApproachCubic.inertialize(atRelease.root.position.y - last.root.position.y, atRelease.rootRate.y, durOut),
        z: warpApproachCubic.inertialize(atRelease.root.position.z - last.root.position.z, atRelease.rootRate.z, durOut),
      }
    : null;
  const unitEase = warpApproachCubic.inertialize(1, 0, durOut);

  const out: IBlendSample[] = [];
  for (let i: number = 0; i < samples.length; ++i) {
    if (samples[i]!.second < tRelease - 1e-9) out.push(samples[i]!);
  }
  // Exact entry knot at tRelease preserving C1 continuity from the preceding motion.
  const releaseRates = new Map<number, number>();
  for (const [c, poly] of coordPolys) {
    releaseRates.set(c, warpApproachCubic.evaluateInertializer(poly, 0).rate);
  }
  const releaseRootRate: IAutoMovieVector3 | undefined = rootPolys !== null
    ? {
        x: rootPolys.x.duration > 0 ? warpApproachCubic.evaluateInertializer(rootPolys.x, 0).rate : 0,
        y: rootPolys.y.duration > 0 ? warpApproachCubic.evaluateInertializer(rootPolys.y, 0).rate : 0,
        z: rootPolys.z.duration > 0 ? warpApproachCubic.evaluateInertializer(rootPolys.z, 0).rate : 0,
      }
    : undefined;
  out.push({
    second: tRelease,
    root: atRelease.root,
    ...(releaseRootRate !== undefined ? { rootRate: releaseRootRate } : {}),
    values: atRelease.values,
    rates: releaseRates,
  });

  // Sample overshoot-free quintic decay knots across (tRelease, tEnd] with exact rates.
  for (const u of [0.25, 0.5, 0.75, 1.0]) {
    const tau: number = u * durOut;
    const sec: number = u === 1.0 ? tEnd : tRelease + tau;
    const values: Float64Array = last.values.slice();
    const rates = new Map<number, number>();
    for (const c of writtenCoords) {
      const poly = coordPolys.get(c);
      if (poly === undefined || poly.duration <= 0) {
        values[c] = last.values[c]!;
        rates.set(c, 0);
        continue;
      }
      const { value: dx, rate: dr } = warpApproachCubic.evaluateInertializer(poly, tau);
      const coord = rig.coordinates[c]!;
      const raw: number = last.values[c]! + dx;
      const clamped: number = raw < coord.least ? coord.least : raw > coord.most ? coord.most : raw;
      values[c] = clamped;
      rates.set(c, clamped === raw ? dr : 0);
    }
    let root: IAutoMovieRigidTransform = last.root;
    let rootRate: IAutoMovieVector3 | undefined;
    if (rootPolys !== null) {
      const ex = warpApproachCubic.evaluateInertializer(rootPolys.x, tau);
      const ey = warpApproachCubic.evaluateInertializer(rootPolys.y, tau);
      const ez = warpApproachCubic.evaluateInertializer(rootPolys.z, tau);
      const alpha: number = 1 - warpApproachCubic.evaluateInertializer(unitEase, tau).value;
      root = {
        position: {
          x: last.root.position.x + ex.value,
          y: last.root.position.y + ey.value,
          z: last.root.position.z + ez.value,
        },
        rotation: slerp(atRelease.root.rotation, last.root.rotation, alpha),
      };
      rootRate = { x: ex.rate, y: ey.rate, z: ez.rate };
    }
    out.push({
      second: sec,
      root,
      ...(rootRate !== undefined ? { rootRate } : {}),
      values,
      rates,
    });
  }
  return out;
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
