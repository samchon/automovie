import {
  AutoMovieGeometryLoftFrameSource,
  AutoMovieGeometryLoftSectionSource,
  AutoMovieGeometryLoftViewSource,
} from "@automovie/geometry";
import { AutoMovieCoreViewLoft } from "@automovie/core";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftViewSource,
  IAutoMovieViewAxis,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import type { IHumanConicLoftResolver } from "../../conic/conic-loft/IHumanConicLoftResolver";
import type { IHumanSplineRingSampler } from "../../conic/conic-loft/IHumanSplineRingSampler";
import { humanConicLoftResolver } from "../../conic/conic-loft/humanConicLoftResolver";
import { prepareHumanSplineRingSampler } from "../../conic/conic-loft/prepareHumanSplineRingSampler";
import { sampleHumanConicRing } from "../../conic/conic-loft/sampleHumanConicRing";
import type { IHumanConstructionPhaseTimer } from "../../construction-cache/IHumanConstructionPhaseTimer";
import type { HumanRootCast } from "./HumanRootCast";

/** The parent's wall about some points, cast against as triangles. */
export function prepareHumanRootCast(
  parent: IAutoMovieHumanConicLoft.IFamily,
  centres: readonly (readonly number[])[],
  resolver?: IHumanConicLoftResolver,
  phaseTimer?: IHumanConstructionPhaseTimer,
): HumanRootCast {
  /** How far from a place, and along the parent from its end, its wall is read, mm. */
  const REGISTER_SPAN_MM: number = 130;

  /** Phases of each ring the parent is cast against as, and rings of its closed end. */
  const REGISTER_PHASES: number = 240;
  const REGISTER_RINGS: number = 24;

  function measureIf<T>(name: string, fn: () => T): T {
    return phaseTimer === undefined ? fn() : phaseTimer.measure(name, fn);
  }
  const tip: IAutoMovieHumanConicLoft.ITip | null = parent.tips?.[1] ?? null;
  const to: number = tip === null ? parent.knots.at(-1)! : tip.from;
  const from: number = Math.max(parent.knots[0]!, to - REGISTER_SPAN_MM);
  const count: number = Math.ceil(to - from);
  const stations: number[] = Array.from(
    { length: count + 1 },
    (_: unknown, k: number): number =>
      k === count ? to : from + ((to - from) * k) / count,
  );
  const dome: number[] =
    tip === null
      ? []
      : Array.from(
          { length: REGISTER_RINGS },
          (_: unknown, k: number): number =>
            tip.from + ((tip.tip - tip.from) * (k + 1)) / (REGISTER_RINGS + 1),
        );
  const allStations: number[] = [...stations, ...dome];
  const ringCount: number = allStations.length;
  const stripCount: number = Math.max(0, ringCount - 1);
  const wallCount: number = stations.length;
  type ParentRelief = NonNullable<
    IAutoMovieHumanConicLoft.IFamily["reliefs"]
  >[number];
  const reliefs: readonly ParentRelief[] = parent.reliefs ?? [];
  const reliefMargins: number[] = reliefs.map(
    (relief: ParentRelief): number => {
      let maxAbs: number = 0;
      const heights: readonly number[] = relief.heights;
      for (let h: number = 0; h < heights.length; ++h) {
        const v: number = Math.abs(heights[h]!);
        if (v > maxAbs) maxAbs = v;
      }
      return maxAbs;
    },
  );
  function reliefMarginAt(station: number): number {
    let sum: number = 0;
    for (let r: number = 0; r < reliefs.length; ++r) {
      const span: { readonly start: number; readonly end: number } =
        reliefs[r]!.stations;
      if (station >= span.start && station <= span.end)
        sum += reliefMargins[r]!;
    }
    return sum;
  }
  function hasReliefAt(station: number): boolean {
    for (let r: number = 0; r < reliefs.length; ++r) {
      const span: { readonly start: number; readonly end: number } =
        reliefs[r]!.stations;
      if (station >= span.start && station <= span.end) return true;
    }
    return false;
  }

  const activeResolver: IHumanConicLoftResolver | null =
    parent.native === undefined
      ? (resolver ?? humanConicLoftResolver(parent))
      : null;
  const frames: (IAutoMovieLoftSectionFrame | undefined)[] = new Array<
    IAutoMovieLoftSectionFrame | undefined
  >(ringCount);
  const stripBoundMinX: Float64Array = new Float64Array(stripCount);
  const stripBoundMaxX: Float64Array = new Float64Array(stripCount);
  const stripBoundMinY: Float64Array = new Float64Array(stripCount);
  const stripBoundMaxY: Float64Array = new Float64Array(stripCount);
  const stripBoundMinZ: Float64Array = new Float64Array(stripCount);
  const stripBoundMaxZ: Float64Array = new Float64Array(stripCount);
  const stripEmptyBySpan: Uint8Array = new Uint8Array(stripCount);
  measureIf("rootMerge.register.bounds", (): void => {
    const parentAxis: IAutoMovieViewAxis.IAxis =
      AutoMovieHumanConicLoft.axis(parent);
    const originsX: Float64Array = new Float64Array(ringCount);
    const originsY: Float64Array = new Float64Array(ringCount);
    const originsZ: Float64Array = new Float64Array(ringCount);
    const ringMinX: Float64Array = new Float64Array(ringCount);
    const ringMaxX: Float64Array = new Float64Array(ringCount);
    const ringMinY: Float64Array = new Float64Array(ringCount);
    const ringMaxY: Float64Array = new Float64Array(ringCount);
    const ringMinZ: Float64Array = new Float64Array(ringCount);
    const ringMaxZ: Float64Array = new Float64Array(ringCount);
    const stationRadius: Float64Array = new Float64Array(ringCount);
    const tipCentreShift: number =
      tip?.centre === undefined
        ? 0
        : Math.hypot(tip.centre[0], tip.centre[1]);
    let wallEndRadius: number = 0;
    for (let i: number = 0; i < ringCount; ++i) {
      const s: number = allStations[i]!;
      const frame: IAutoMovieLoftSectionFrame = parentAxis.at(s);
      frames[i] = frame;
      const ox: number = frame.origin[0];
      const oy: number = frame.origin[1];
      const oz: number = frame.origin[2];
      originsX[i] = ox;
      originsY[i] = oy;
      originsZ[i] = oz;
      if (activeResolver === null) {
        stationRadius[i] = Infinity;
        ringMinX[i] = -Infinity;
        ringMaxX[i] = Infinity;
        ringMinY[i] = -Infinity;
        ringMaxY[i] = Infinity;
        ringMinZ[i] = -Infinity;
        ringMaxZ[i] = Infinity;
      } else if (i < wallCount) {
        const input: {
          readonly points: readonly AutoMovieVector2Tuple[];
          readonly tangents: readonly AutoMovieVector2Tuple[];
        } = activeResolver.resolve(s).input;
        const pts: readonly AutoMovieVector2Tuple[] = input.points;
        const tans: readonly AutoMovieVector2Tuple[] = input.tangents;
        const m: number = pts.length;
        let minU: number = Infinity;
        let maxU: number = -Infinity;
        let minV: number = Infinity;
        let maxV: number = -Infinity;
        let maxPt: number = 0;
        let hullExact: boolean = m >= 2 && tans.length === m;
        for (let k: number = 0; k < m; ++k) {
          const p0: AutoMovieVector2Tuple = pts[k]!;
          const u0: number = p0[0];
          const v0: number = p0[1];
          if (u0 < minU) minU = u0;
          if (u0 > maxU) maxU = u0;
          if (v0 < minV) minV = v0;
          if (v0 > maxV) maxV = v0;
          const r: number = Math.hypot(u0, v0);
          if (r > maxPt) maxPt = r;
          if (!hullExact) continue;
          // Every rational quadratic Bézier conic arc with positive weight
          // stays strictly inside the convex hull of `(P_k, Q_k, P_{k+1})`,
          // where `Q_k` is the forward intersection of the endpoint tangents.
          const p1: AutoMovieVector2Tuple = pts[(k + 1) % m]!;
          const t0: AutoMovieVector2Tuple = tans[k]!;
          const t1: AutoMovieVector2Tuple = tans[(k + 1) % m]!;
          const det: number = t1[0] * t0[1] - t0[0] * t1[1];
          if (Math.abs(det) <= 1e-9) {
            hullExact = false;
            continue;
          }
          const du: number = p1[0] - u0;
          const dv: number = p1[1] - v0;
          const alpha: number = (dv * t1[0] - du * t1[1]) / det;
          const beta: number = (t0[0] * dv - t0[1] * du) / det;
          if (!(alpha >= 0 && beta >= 0)) {
            hullExact = false;
            continue;
          }
          const qu: number = u0 + alpha * t0[0];
          const qv: number = v0 + alpha * t0[1];
          if (qu < minU) minU = qu;
          if (qu > maxU) maxU = qu;
          if (qv < minV) minV = qv;
          if (qv > maxV) maxV = qv;
        }
        if (!hullExact) {
          const fallback: number = 2 * maxPt + 1;
          minU = -fallback;
          maxU = fallback;
          minV = -fallback;
          maxV = fallback;
        }
        const reliefMargin: number = reliefMarginAt(s);
        const padRing: number = reliefMargin + 1e-3;
        const ux: number = frame.u[0];
        const uy: number = frame.u[1];
        const uz: number = frame.u[2];
        const vx: number = frame.v[0];
        const vy: number = frame.v[1];
        const vz: number = frame.v[2];
        const uMinX: number = minU * ux;
        const uMaxX: number = maxU * ux;
        const vMinX: number = minV * vx;
        const vMaxX: number = maxV * vx;
        ringMinX[i] =
          ox +
          (uMinX < uMaxX ? uMinX : uMaxX) +
          (vMinX < vMaxX ? vMinX : vMaxX) -
          padRing;
        ringMaxX[i] =
          ox +
          (uMinX > uMaxX ? uMinX : uMaxX) +
          (vMinX > vMaxX ? vMinX : vMaxX) +
          padRing;
        const uMinY: number = minU * uy;
        const uMaxY: number = maxU * uy;
        const vMinY: number = minV * vy;
        const vMaxY: number = maxV * vy;
        ringMinY[i] =
          oy +
          (uMinY < uMaxY ? uMinY : uMaxY) +
          (vMinY < vMaxY ? vMinY : vMaxY) -
          padRing;
        ringMaxY[i] =
          oy +
          (uMinY > uMaxY ? uMinY : uMaxY) +
          (vMinY > vMaxY ? vMinY : vMaxY) +
          padRing;
        const uMinZ: number = minU * uz;
        const uMaxZ: number = maxU * uz;
        const vMinZ: number = minV * vz;
        const vMaxZ: number = maxV * vz;
        ringMinZ[i] =
          oz +
          (uMinZ < uMaxZ ? uMinZ : uMaxZ) +
          (vMinZ < vMaxZ ? vMinZ : vMaxZ) -
          padRing;
        ringMaxZ[i] =
          oz +
          (uMinZ > uMaxZ ? uMinZ : uMaxZ) +
          (vMinZ > vMaxZ ? vMinZ : vMaxZ) +
          padRing;
        const maxAbsU: number =
          Math.abs(minU) > Math.abs(maxU) ? Math.abs(minU) : Math.abs(maxU);
        const maxAbsV: number =
          Math.abs(minV) > Math.abs(maxV) ? Math.abs(minV) : Math.abs(maxV);
        const wallBound: number = Math.hypot(maxAbsU, maxAbsV);
        if (i === wallCount - 1) wallEndRadius = wallBound;
        stationRadius[i] = wallBound + padRing;
      } else {
        const domeR: number =
          wallEndRadius + tipCentreShift + reliefMarginAt(s) + 1;
        stationRadius[i] = domeR;
        ringMinX[i] = ox - domeR;
        ringMaxX[i] = ox + domeR;
        ringMinY[i] = oy - domeR;
        ringMaxY[i] = oy + domeR;
        ringMinZ[i] = oz - domeR;
        ringMaxZ[i] = oz + domeR;
      }
    }

    for (let i: number = 0; i < stripCount; ++i) {
      const ax: number = originsX[i]!;
      const ay: number = originsY[i]!;
      const az: number = originsZ[i]!;
      stripBoundMinX[i] =
        ringMinX[i]! < ringMinX[i + 1]! ? ringMinX[i]! : ringMinX[i + 1]!;
      stripBoundMaxX[i] =
        ringMaxX[i]! > ringMaxX[i + 1]! ? ringMaxX[i]! : ringMaxX[i + 1]!;
      stripBoundMinY[i] =
        ringMinY[i]! < ringMinY[i + 1]! ? ringMinY[i]! : ringMinY[i + 1]!;
      stripBoundMaxY[i] =
        ringMaxY[i]! > ringMaxY[i + 1]! ? ringMaxY[i]! : ringMaxY[i + 1]!;
      stripBoundMinZ[i] =
        ringMinZ[i]! < ringMinZ[i + 1]! ? ringMinZ[i]! : ringMinZ[i + 1]!;
      stripBoundMaxZ[i] =
        ringMaxZ[i]! > ringMaxZ[i + 1]! ? ringMaxZ[i]! : ringMaxZ[i + 1]!;
      const rA: number = stationRadius[i]!;
      if (Number.isFinite(rA)) {
        // Every quad in strip i requires lowRing vertex a within REGISTER_SPAN_MM
        // of at least one centre; if the entire low ring lies beyond that radius
        // from all centres, the strip is provably empty.
        let nearAny: boolean = false;
        const limit: number = REGISTER_SPAN_MM + rA;
        const limitSq: number = limit * limit;
        for (let cIdx: number = 0; cIdx < centres.length; ++cIdx) {
          const o: readonly number[] = centres[cIdx]!;
          const dx: number = ax - o[0]!;
          const dy: number = ay - o[1]!;
          const dz: number = az - o[2]!;
          if (dx * dx + dy * dy + dz * dz <= limitSq) {
            nearAny = true;
            break;
          }
        }
        if (!nearAny) stripEmptyBySpan[i] = 1;
      }
    }
  });

  let cachedPart: IAutoMovieViewPart | null = null;
  let direct: IAutoMovieLoftViewSource.ISource | undefined;
  let regularEnd: number = to;
  function ensurePart(): IAutoMovieViewPart {
    if (cachedPart !== null) return cachedPart;
    // Sampling only reads uniform `REGISTER_PHASES`, never `chain.phases`,
    // so stripping `turn` avoids wasted phase-turn scans bit-identically.
    cachedPart = measureIf(
      "rootMerge.register.partBuild",
      (): IAutoMovieViewPart =>
        AutoMovieHumanConicLoft.part(
          parent.turn === undefined ? parent : { ...parent, turn: undefined },
          stations,
          activeResolver ?? resolver,
        ),
    );
    const source: IAutoMovieLoftViewSource.IResult | null =
      AutoMovieGeometryLoftViewSource.create(cachedPart);
    if (source?.success) {
      direct = source.value;
      // View lofts keep the authored non-pole layers and may insert more
      // toward the pole. The last authored ring therefore bounds the range
      // guaranteed to use the direct section law, even on the closing dome.
      if (
        parent.native === undefined &&
        (cachedPart.pole === "top" || cachedPart.pole === "both")
      )
        regularEnd = Math.max(to, cachedPart.stations.at(-2) ?? to);
    }
    return cachedPart;
  }

  let cachedWallSampler: IHumanSplineRingSampler | null = null;
  let cachedFullSampler: IHumanSplineRingSampler | null = null;
  function ensureFullSampler(): IHumanSplineRingSampler {
    if (cachedFullSampler !== null) return cachedFullSampler;
    const part: IAutoMovieViewPart = ensurePart();
    const loft: IAutoMovieViewLoft.IResult = measureIf(
      "rootMerge.register.loftCreate",
      (): IAutoMovieViewLoft.IResult => AutoMovieCoreViewLoft.create(part),
    );
    if (loft.chain === null)
      throw new Error("root merge: " + parent.name + " does not loft");
    cachedFullSampler = prepareHumanSplineRingSampler(
      loft.chain,
      REGISTER_PHASES,
      direct,
      direct === undefined ? undefined : part.axis,
    );
    return cachedFullSampler;
  }
  function ensureSampler(station: number): IHumanSplineRingSampler {
    if (cachedFullSampler !== null) return cachedFullSampler;
    const part: IAutoMovieViewPart = ensurePart();
    if (station > regularEnd) return ensureFullSampler();
    if (cachedWallSampler !== null) return cachedWallSampler;
    if (direct !== undefined && stations.length >= 2) {
      const firstS: number = stations[0]!;
      const lastS: number = regularEnd;
      const zeroCoef: number[] = new Array<number>(2 * part.order).fill(0);
      let lightChain: IAutoMovieLoftChain = {
        name: part.name,
        basis: "spline",
        order: part.order,
        rule: "polar",
        samples: part.samples,
        layers: [
          {
            y: firstS,
            frame: part.axis.at(firstS),
            coefficients: zeroCoef,
            slopes: zeroCoef,
          },
          {
            y: lastS,
            frame: part.axis.at(lastS),
            coefficients: zeroCoef,
            slopes: zeroCoef,
          },
        ],
        ...(part.reliefs === undefined ? {} : { reliefs: part.reliefs }),
      };
      lightChain = AutoMovieGeometryLoftFrameSource.retain(lightChain, part.axis);
      lightChain = AutoMovieGeometryLoftSectionSource.retain(
        lightChain,
        direct,
      );
      cachedWallSampler = prepareHumanSplineRingSampler(
        lightChain,
        REGISTER_PHASES,
        direct,
        part.axis,
      );
      return cachedWallSampler;
    }
    return ensureFullSampler();
  }

  const ringCache: (Float64Array | undefined)[] = new Array<
    Float64Array | undefined
  >(ringCount);
  function ringAt(index: number): Float64Array {
    const existing: Float64Array | undefined = ringCache[index];
    if (existing !== undefined) return existing;
    const s: number = allStations[index]!;
    if (
      activeResolver !== null &&
      index < wallCount &&
      !hasReliefAt(s)
    ) {
      const direct: Float64Array | null = measureIf(
        "rootMerge.register.directRing",
        (): Float64Array | null =>
          sampleHumanConicRing(
            activeResolver.resolve(s).input,
            frames[index]!,
            REGISTER_PHASES,
          ),
      );
      if (direct !== null) {
        ringCache[index] = direct;
        return direct;
      }
    }
    const sampler: IHumanSplineRingSampler = ensureSampler(s);
    const out: Float64Array = measureIf(
      "rootMerge.register.ringSample",
      (): Float64Array => sampler.sample(s),
    );
    ringCache[index] = out;
    return out;
  }

  interface IRingStrip {
    readonly minX: number;
    readonly maxX: number;
    readonly minY: number;
    readonly maxY: number;
    readonly minZ: number;
    readonly maxZ: number;
    readonly low: Float64Array;
    readonly high: Float64Array;
    readonly starts: Uint16Array;
  }
  const stripCache: (IRingStrip | null | undefined)[] = new Array<
    IRingStrip | null | undefined
  >(stripCount);
  const spanSq: number = REGISTER_SPAN_MM * REGISTER_SPAN_MM;
  const pad: number = 1e-9;

  function buildStrip(i: number): IRingStrip | null {
    const lowRing: Float64Array = ringAt(i);
    const highRing: Float64Array = ringAt(i + 1);
    // Adjacent strips already share sampled rings. Index each admitted
    // quad by its first coordinate offset (at most 3 * 239).
    const starts: Uint16Array = new Uint16Array(REGISTER_PHASES);
    let used: number = 0;
    let minX: number = Infinity;
    let maxX: number = -Infinity;
    let minY: number = Infinity;
    let maxY: number = -Infinity;
    let minZ: number = Infinity;
    let maxZ: number = -Infinity;
    for (let k: number = 0; k < REGISTER_PHASES; ++k) {
      const j: number = (k + 1) % REGISTER_PHASES;
      const offK: number = 3 * k;
      const offJ: number = 3 * j;
      const ax: number = lowRing[offK]!;
      const ay: number = lowRing[offK + 1]!;
      const az: number = lowRing[offK + 2]!;
      let far: boolean = true;
      for (let cIdx: number = 0; cIdx < centres.length; ++cIdx) {
        const o: readonly number[] = centres[cIdx]!;
        const dx: number = ax - o[0]!;
        const dy: number = ay - o[1]!;
        const dz: number = az - o[2]!;
        if (dx * dx + dy * dy + dz * dz <= spanSq) {
          far = false;
          break;
        }
      }
      if (far) continue;
      const bx: number = highRing[offK]!;
      const by: number = highRing[offK + 1]!;
      const bz: number = highRing[offK + 2]!;
      const dxPt: number = highRing[offJ]!;
      const dyPt: number = highRing[offJ + 1]!;
      const dzPt: number = highRing[offJ + 2]!;
      const gx: number = lowRing[offJ]!;
      const gy: number = lowRing[offJ + 1]!;
      const gz: number = lowRing[offJ + 2]!;
      if (ax < minX) minX = ax;
      if (ax > maxX) maxX = ax;
      if (bx < minX) minX = bx;
      if (bx > maxX) maxX = bx;
      if (dxPt < minX) minX = dxPt;
      if (dxPt > maxX) maxX = dxPt;
      if (gx < minX) minX = gx;
      if (gx > maxX) maxX = gx;
      if (ay < minY) minY = ay;
      if (ay > maxY) maxY = ay;
      if (by < minY) minY = by;
      if (by > maxY) maxY = by;
      if (dyPt < minY) minY = dyPt;
      if (dyPt > maxY) maxY = dyPt;
      if (gy < minY) minY = gy;
      if (gy > maxY) maxY = gy;
      if (az < minZ) minZ = az;
      if (az > maxZ) maxZ = az;
      if (bz < minZ) minZ = bz;
      if (bz > maxZ) maxZ = bz;
      if (dzPt < minZ) minZ = dzPt;
      if (dzPt > maxZ) maxZ = dzPt;
      if (gz < minZ) minZ = gz;
      if (gz > maxZ) maxZ = gz;
      starts[used++] = offK;
    }
    if (used === 0) return null;
    return {
      minX: minX - pad,
      maxX: maxX + pad,
      minY: minY - pad,
      maxY: maxY + pad,
      minZ: minZ - pad,
      maxZ: maxZ + pad,
      low: lowRing,
      high: highRing,
      starts: used === REGISTER_PHASES ? starts : starts.subarray(0, used),
    };
  }

  const candIdx: Int32Array = new Int32Array(stripCount);
  const candMinT: Float64Array = new Float64Array(stripCount);

  return (
    origin: AutoMovieVector3Tuple,
    direction: AutoMovieVector3Tuple,
  ): number | null => {
    const ox: number = origin[0];
    const oy: number = origin[1];
    const oz: number = origin[2];
    const dx: number = direction[0];
    const dy: number = direction[1];
    const dz: number = direction[2];
    const dirLen: number = Math.hypot(dx, dy, dz);
    if (dirLen === 0) return null;
    const invX: number = dx !== 0 ? 1 / dx : 0;
    const invY: number = dy !== 0 ? 1 / dy : 0;
    const invZ: number = dz !== 0 ? 1 / dz : 0;
    // Collect candidate strips whose exact planar conic-hull world AABB
    // intersects the positive ray and traverse them front-to-back by exact
    // ray-AABB entry distance `minT`, so once the nearest hit `best` is
    // found every strip with `minT > best + 1e-9` breaks early without
    // lazily building or sampling rings.
    let candCount: number = 0;
    for (let sIdx: number = 0; sIdx < stripCount; ++sIdx) {
      if (stripEmptyBySpan[sIdx] === 1) continue;
      let tNear: number = 0;
      let tFar: number = Infinity;
      if (dx === 0) {
        if (ox < stripBoundMinX[sIdx]! || ox > stripBoundMaxX[sIdx]!) continue;
      } else {
        const tx1: number = (stripBoundMinX[sIdx]! - ox) * invX;
        const tx2: number = (stripBoundMaxX[sIdx]! - ox) * invX;
        const loX: number = tx1 < tx2 ? tx1 : tx2;
        const hiX: number = tx1 < tx2 ? tx2 : tx1;
        if (loX > tNear) tNear = loX;
        if (hiX < tFar) tFar = hiX;
        if (tNear > tFar) continue;
      }
      if (dy === 0) {
        if (oy < stripBoundMinY[sIdx]! || oy > stripBoundMaxY[sIdx]!) continue;
      } else {
        const ty1: number = (stripBoundMinY[sIdx]! - oy) * invY;
        const ty2: number = (stripBoundMaxY[sIdx]! - oy) * invY;
        const loY: number = ty1 < ty2 ? ty1 : ty2;
        const hiY: number = ty1 < ty2 ? ty2 : ty1;
        if (loY > tNear) tNear = loY;
        if (hiY < tFar) tFar = hiY;
        if (tNear > tFar) continue;
      }
      if (dz === 0) {
        if (oz < stripBoundMinZ[sIdx]! || oz > stripBoundMaxZ[sIdx]!) continue;
      } else {
        const tz1: number = (stripBoundMinZ[sIdx]! - oz) * invZ;
        const tz2: number = (stripBoundMaxZ[sIdx]! - oz) * invZ;
        const loZ: number = tz1 < tz2 ? tz1 : tz2;
        const hiZ: number = tz1 < tz2 ? tz2 : tz1;
        if (loZ > tNear) tNear = loZ;
        if (hiZ < tFar) tFar = hiZ;
        if (tNear > tFar) continue;
      }
      let pos: number = candCount;
      while (pos > 0 && candMinT[pos - 1]! > tNear) {
        candMinT[pos] = candMinT[pos - 1]!;
        candIdx[pos] = candIdx[pos - 1]!;
        --pos;
      }
      candMinT[pos] = tNear;
      candIdx[pos] = sIdx;
      ++candCount;
    }
    let best: number | null = null;
    for (let c: number = 0; c < candCount; ++c) {
      if (best !== null && candMinT[c]! > best + 1e-9) break;
      const sIdx: number = candIdx[c]!;
      let strip: IRingStrip | null | undefined = stripCache[sIdx];
      if (strip === undefined) {
        strip = buildStrip(sIdx);
        stripCache[sIdx] = strip;
      }
      if (strip === null) continue;
      let tMin: number = 0;
      let tMax: number = best ?? Infinity;
      if (dx === 0) {
        if (ox < strip.minX || ox > strip.maxX) continue;
      } else {
        const tx1: number = (strip.minX - ox) * invX;
        const tx2: number = (strip.maxX - ox) * invX;
        const loX: number = tx1 < tx2 ? tx1 : tx2;
        const hiX: number = tx1 < tx2 ? tx2 : tx1;
        if (loX > tMin) tMin = loX;
        if (hiX < tMax) tMax = hiX;
        if (tMin > tMax) continue;
      }
      if (dy === 0) {
        if (oy < strip.minY || oy > strip.maxY) continue;
      } else {
        const ty1: number = (strip.minY - oy) * invY;
        const ty2: number = (strip.maxY - oy) * invY;
        const loY: number = ty1 < ty2 ? ty1 : ty2;
        const hiY: number = ty1 < ty2 ? ty2 : ty1;
        if (loY > tMin) tMin = loY;
        if (hiY < tMax) tMax = hiY;
        if (tMin > tMax) continue;
      }
      if (dz === 0) {
        if (oz < strip.minZ || oz > strip.maxZ) continue;
      } else {
        const tz1: number = (strip.minZ - oz) * invZ;
        const tz2: number = (strip.maxZ - oz) * invZ;
        const loZ: number = tz1 < tz2 ? tz1 : tz2;
        const hiZ: number = tz1 < tz2 ? tz2 : tz1;
        if (loZ > tMin) tMin = loZ;
        if (hiZ < tMax) tMax = hiZ;
        if (tMin > tMax) continue;
      }
      const { low, high, starts }: IRingStrip = strip;
      for (let i: number = 0; i < starts.length; ++i) {
        const off: number = starts[i]!;
        const next: number = off + 3 === low.length ? 0 : off + 3;
        const ax: number = low[off]!;
        const ay: number = low[off + 1]!;
        const az: number = low[off + 2]!;
        const wx: number = ox - ax;
        const wy: number = oy - ay;
        const wz: number = oz - az;
        // Both triangles start at the same low-ring vertex and share the
        // diagonal to the next high-ring vertex, in opposite edge slots.
        const cx: number = high[next]! - ax;
        const cy: number = high[next + 1]! - ay;
        const cz: number = high[next + 2]! - az;
        for (let side: number = 0; side < 2; ++side) {
          const ex: number = side === 0 ? high[off]! - ax : cx;
          const ey: number = side === 0 ? high[off + 1]! - ay : cy;
          const ez: number = side === 0 ? high[off + 2]! - az : cz;
          const fx: number = side === 0 ? cx : low[next]! - ax;
          const fy: number = side === 0 ? cy : low[next + 1]! - ay;
          const fz: number = side === 0 ? cz : low[next + 2]! - az;
          const qx: number = dy * fz - dz * fy;
          const qy: number = dz * fx - dx * fz;
          const qz: number = dx * fy - dy * fx;
          const det: number = ex * qx + ey * qy + ez * qz;
          if (det === 0) continue;
          const u: number = (wx * qx + wy * qy + wz * qz) / det;
          if (u < 0 || u > 1) continue;
          const rx: number = wy * ez - wz * ey;
          const ry: number = wz * ex - wx * ez;
          const rz: number = wx * ey - wy * ex;
          const v: number = (dx * rx + dy * ry + dz * rz) / det;
          if (v < 0 || u + v > 1) continue;
          const h: number = (fx * rx + fy * ry + fz * rz) / det;
          if (h > 0 && (best === null || h < best)) best = h;
        }
      }
    }
    return best;
  };
}
