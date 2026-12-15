import {
  AutoMovieCoreLoftCapSource,
  AutoMovieCoreLoftCoefficientSource,
  AutoMovieCoreLoftFrameSource,
  AutoMovieCoreLoftPoint,
  AutoMovieCoreLoftSection,
  AutoMovieCoreLoftViewRead,
  AutoMovieCoreStationHermite,
  AutoMovieCoreViewChain,
} from "@automovie/core";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieLoftChain,
  IAutoMovieLoftCoefficientSource,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { humanCalibratedSection } from "../../result/humanCalibratedSection";

const GUIDE_TANGENTS: readonly AutoMovieVector2Tuple[] = [
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 0],
];

function buildNativeChainInput(
  inputs: IAutoMovieLoftViewRead.IValues,
): IAutoMovieViewChain.IInput | null {
  if (inputs.splits !== undefined && inputs.pieces !== undefined) return null;
  const extents: readonly number[] = inputs.extents;
  const shoulders: readonly number[] = inputs.shoulders;
  const touch: readonly number[] | undefined = inputs.touch;
  if (
    extents.length !== 4 ||
    shoulders.length !== 4 ||
    (touch !== undefined && touch.length !== 4)
  )
    return null;

  const t0: number = touch === undefined ? 0 : touch[0]!;
  const t1: number = touch === undefined ? 0 : touch[1]!;
  const t2: number = touch === undefined ? 0 : touch[2]!;
  const t3: number = touch === undefined ? 0 : touch[3]!;
  const guides: readonly AutoMovieVector2Tuple[] = [
    [extents[0]!, t0],
    [t1, extents[1]!],
    [-extents[2]!, t2],
    [t3, -extents[3]!],
  ];

  const points: AutoMovieVector2Tuple[] = [];
  const tangents: AutoMovieVector2Tuple[] = [];
  const pieces: number[] = [];
  for (let q: number = 0; q < 4; ++q) {
    points.push(guides[q]!);
    tangents.push(GUIDE_TANGENTS[q]!);
    pieces.push(shoulders[q]!);
    const singleSplit: readonly number[] | undefined = inputs.splits?.[q];
    if (singleSplit !== undefined) {
      if (singleSplit.length !== 4) return null;
      const angle: number = singleSplit[2]!;
      points.push([singleSplit[0]!, singleSplit[1]!]);
      tangents.push([Math.cos(angle), Math.sin(angle)]);
      pieces.push(singleSplit[3]!);
    } else {
      const splitList: readonly (readonly number[])[] | undefined =
        inputs.pieces?.[q];
      if (splitList !== undefined) {
        for (let i: number = 0; i < splitList.length; ++i) {
          const split: readonly number[] = splitList[i]!;
          if (split.length !== 4) return null;
          const angle: number = split[2]!;
          points.push([split[0]!, split[1]!]);
          tangents.push([Math.cos(angle), Math.sin(angle)]);
          pieces.push(split[3]!);
        }
      }
    }
  }
  return { points, tangents, shoulders: pieces };
}

/**
 * Sample a uniform `rows x phaseSamples` distal digit skin grid from a loft
 * chain directly into a contiguous `Float64Array(rows * phaseSamples * 3)`.
 *
 * Accelerates both canonical pre-nail loft forms with zero per-sample heap
 * allocations while preserving machine-precision parity with
 * `AutoMovieCoreLoftPoint.sampler`:
 * 1. Native-source view chains (`chain.nativeSource?.kind === "view"` without
 *    section spans, endpoint overrides, lifts, or reliefs — the canonical
 *    F1 digit loft produced by `humanConicLoftCreate`): precomputes
 *    `(cosPhi, sinPhi)` once across the shared `phaseSamples` ring and sweeps
 *    every station's conic chain with a monotone O(K + P) arc cursor and
 *    inline scalar ray-conic solver.
 * 2. Bare uniform periodic cubic B-spline chains (`chain.basis === "spline"`
 *    with `!AutoMovieCoreLoftSection.present(chain)`): precomputes the 4
 *    periodic cubic B-spline basis weights and control indices once across all
 *    rows and combines each row's Hermite controls once into a reusable buffer.
 *
 * Any non-matching chain, cap-pole station, or un-admitted row falls back
 * cleanly to `AutoMovieCoreLoftPoint.sampler`.
 */
export function sampleSplineLoftGrid(
  chain: IAutoMovieLoftChain,
  first: number,
  end: number,
  rows: number,
  pitch: number,
  phaseSamples: number,
): Float64Array {
  const twoPi: number = 2 * Math.PI;
  const phaseAngles: Float64Array = new Float64Array(phaseSamples);
  for (let j: number = 0; j < phaseSamples; ++j)
    phaseAngles[j] = (twoPi * j) / phaseSamples;
  const net: Float64Array = new Float64Array(rows * phaseSamples * 3);

  const layers: readonly IAutoMovieLoftChain.ILayer[] = chain.layers;
  const layerCount: number = layers.length;
  const bareStructure: boolean =
    chain.solid === undefined &&
    (chain.reliefs === undefined || chain.reliefs.length === 0) &&
    layerCount >= 2 &&
    !layers.some(
      (layer: IAutoMovieLoftChain.ILayer): boolean =>
        layer.lift !== undefined || layer.sectionSource !== undefined,
    );

  function sampleRowFallback(rowIndex: number, station: number): void {
    const at: (phase: number) => AutoMovieVector3Tuple = humanCalibratedSection(
      AutoMovieCoreLoftPoint.sampler(chain, station),
    );
    const rowBase: number = rowIndex * phaseSamples;
    for (let j: number = 0; j < phaseSamples; ++j) {
      const sample: AutoMovieVector3Tuple = at(phaseAngles[j]!);
      const off: number = (rowBase + j) * 3;
      net[off] = sample[0];
      net[off + 1] = sample[1];
      net[off + 2] = sample[2];
    }
  }

  const lastSpan: number = layerCount - 2;
  const minY: number = layerCount > 0 ? layers[0]!.y : 0;
  const maxY: number = layerCount > 0 ? layers[layerCount - 1]!.y : 0;

  // Fast path 1: native-source view chain (canonical F1 digit loft).
  const canBatchNative: boolean =
    bareStructure &&
    chain.nativeSource !== undefined &&
    chain.nativeSource.kind === "view" &&
    (chain.sectionSpans === undefined || chain.sectionSpans.length === 0);

  if (canBatchNative) {
    const viewSource: IAutoMovieLoftViewSource.ISource =
      chain.nativeSource!.data;
    const cosPhi: Float64Array = new Float64Array(phaseSamples);
    const sinPhi: Float64Array = new Float64Array(phaseSamples);
    for (let j: number = 0; j < phaseSamples; ++j) {
      const phi: number = phaseAngles[j]!;
      cosPhi[j] = Math.cos(phi);
      sinPhi[j] = Math.sin(phi);
    }

    let lo: number = 0;
    for (let i: number = 0; i < rows; ++i) {
      const station: number = i === rows - 1 ? end : first + pitch * i;
      if (
        station < minY ||
        station > maxY ||
        AutoMovieCoreLoftCapSource.at(chain, station) !== null
      ) {
        sampleRowFallback(i, station);
        continue;
      }
      while (lo < lastSpan && layers[lo + 1]!.y <= station) ++lo;
      while (lo > 0 && layers[lo]!.y > station) --lo;
      const hi: number = lo + 1;
      const frameRes: ReturnType<typeof AutoMovieCoreLoftFrameSource.frame> =
        AutoMovieCoreLoftFrameSource.frame(chain, station, lo, hi);
      if (!frameRes.success) {
        sampleRowFallback(i, station);
        continue;
      }
      const valuesRes: ReturnType<typeof AutoMovieCoreLoftViewRead.values> =
        AutoMovieCoreLoftViewRead.values(viewSource, station);
      if (!valuesRes.success) {
        sampleRowFallback(i, station);
        continue;
      }
      const chainInput: IAutoMovieViewChain.IInput | null =
        buildNativeChainInput(valuesRes.value);
      if (chainInput === null) {
        sampleRowFallback(i, station);
        continue;
      }
      const section: IAutoMovieViewChain.ISection =
        AutoMovieCoreViewChain.of(chainInput);
      if (section.fault !== null || section.arcs.length === 0) {
        sampleRowFallback(i, station);
        continue;
      }

      const arcs: readonly IAutoMovieViewChain.IArc[] = section.arcs;
      const arcCount: number = arcs.length;
      const firstPhase: number = arcs[0]!.span[0];
      const frame: IAutoMovieLoftSectionFrame = frameRes.value;
      const ox: number = frame.origin[0];
      const oy: number = frame.origin[1];
      const oz: number = frame.origin[2];
      const ux: number = frame.u[0];
      const uy: number = frame.u[1];
      const uz: number = frame.u[2];
      const vx: number = frame.v[0];
      const vy: number = frame.v[1];
      const vz: number = frame.v[2];

      const rowBase: number = i * phaseSamples;
      let cursor: number = 0;
      let rowOk: boolean = true;

      for (let j: number = 0; j < phaseSamples; ++j) {
        let offset: number = (phaseAngles[j]! - firstPhase) % twoPi;
        if (offset < 0) offset += twoPi;
        const p: number = firstPhase + offset;

        let idx: number = cursor;
        if (
          !(
            arcs[idx]!.span[0] <= p &&
            (idx + 1 === arcCount || p < arcs[idx + 1]!.span[0])
          )
        ) {
          if (
            idx + 1 < arcCount &&
            arcs[idx + 1]!.span[0] <= p &&
            (idx + 2 === arcCount || p < arcs[idx + 2]!.span[0])
          ) {
            idx += 1;
          } else {
            let bLo: number = 0;
            let bHi: number = arcCount - 1;
            while (bLo < bHi) {
              const bMid: number = (bLo + bHi + 1) >> 1;
              if (arcs[bMid]!.span[0] <= p) bLo = bMid;
              else bHi = bMid - 1;
            }
            idx = bLo;
          }
          cursor = idx;
        }

        const arc: IAutoMovieViewChain.IArc = arcs[idx]!;
        if (p > arc.span[1]) {
          rowOk = false;
          break;
        }
        const dx: number = cosPhi[j]!;
        const dy: number = sinPhi[j]!;
        const p0x: number = arc.start[0];
        const p0y: number = arc.start[1];
        const ax: number = arc.control[0];
        const ay: number = arc.control[1];
        const p2x: number = arc.end[0];
        const p2y: number = arc.end[1];
        const w: number = arc.weight;

        const alpha: number = dx * p0y - dy * p0x;
        const beta: number = dx * ay - dy * ax;
        const gamma: number = dx * p2y - dy * p2x;
        const A: number = alpha - 2 * w * beta + gamma;
        const B: number = 2 * w * beta - 2 * alpha;
        const C: number = alpha;

        let rootCount: number = 0;
        let r0: number = 0;
        let r1: number = 0;
        if (Math.abs(A) <= 1e-15 * (Math.abs(B) + Math.abs(C))) {
          if (B !== 0) {
            r0 = -C / B;
            rootCount = 1;
          }
        } else {
          const disc: number = B * B - 4 * A * C;
          if (disc >= 0) {
            const q: number = -0.5 * (B + (B < 0 ? -1 : 1) * Math.sqrt(disc));
            r0 = q / A;
            rootCount = 1;
            if (q !== 0) {
              r1 = C / q;
              rootCount = 2;
            }
          }
        }

        let found: boolean = false;
        let along: number = -Infinity;
        let bestX: number = 0;
        let bestY: number = 0;
        for (let k: number = 0; k < rootCount; ++k) {
          const t: number = k === 0 ? r0 : r1;
          if (t < -1e-12 || t > 1 + 1e-12) continue;
          const clamped: number = t < 0 ? 0 : t > 1 ? 1 : t;
          const s: number = 1 - clamped;
          const b0: number = s * s;
          const b1: number = 2 * w * s * clamped;
          const b2: number = clamped * clamped;
          const den: number = b0 + b1 + b2;
          const px: number = (b0 * p0x + b1 * ax + b2 * p2x) / den;
          const py: number = (b0 * p0y + b1 * ay + b2 * p2y) / den;
          const reach: number = px * dx + py * dy;
          if (reach > 0 && reach > along) {
            along = reach;
            bestX = px;
            bestY = py;
            found = true;
          }
        }
        if (!found || !(bestX * bestX + bestY * bestY > 0)) {
          rowOk = false;
          break;
        }
        const off: number = (rowBase + j) * 3;
        net[off] = ox + bestX * ux + bestY * vx;
        net[off + 1] = oy + bestX * uy + bestY * vy;
        net[off + 2] = oz + bestX * uz + bestY * vz;
      }

      if (!rowOk) sampleRowFallback(i, station);
    }
    return net;
  }

  // Fast path 2: bare uniform periodic cubic B-spline chain.
  const canBatchSpline: boolean =
    bareStructure &&
    chain.basis === "spline" &&
    !AutoMovieCoreLoftSection.present(chain);

  if (!canBatchSpline) {
    for (let i: number = 0; i < rows; ++i) {
      const station: number = i === rows - 1 ? end : first + pitch * i;
      sampleRowFallback(i, station);
    }
    return net;
  }

  const order: number = chain.order;
  const idx0: Int32Array = new Int32Array(phaseSamples);
  const idx1: Int32Array = new Int32Array(phaseSamples);
  const idx2: Int32Array = new Int32Array(phaseSamples);
  const idx3: Int32Array = new Int32Array(phaseSamples);
  const wt0: Float64Array = new Float64Array(phaseSamples);
  const wt1: Float64Array = new Float64Array(phaseSamples);
  const wt2: Float64Array = new Float64Array(phaseSamples);
  const wt3: Float64Array = new Float64Array(phaseSamples);
  for (let j: number = 0; j < phaseSamples; ++j) {
    const t: number = phaseAngles[j]!;
    const u: number = ((((t / twoPi) % 1) + 1) % 1) * order;
    const span: number = Math.min(order - 1, Math.floor(u));
    const f: number = u - span;
    const g: number = 1 - f;
    const f2: number = f * f;
    const f3: number = f2 * f;
    wt0[j] = (g * g * g) / 6;
    wt1[j] = (3 * f3 - 6 * f2 + 4) / 6;
    wt2[j] = (-3 * f3 + 3 * f2 + 3 * f + 1) / 6;
    wt3[j] = f3 / 6;
    idx0[j] = (span - 1 + order) % order;
    idx1[j] = span % order;
    idx2[j] = (span + 1) % order;
    idx3[j] = (span + 2) % order;
  }

  const rowC: Float64Array = new Float64Array(2 * order);
  let lo: number = 0;

  for (let i: number = 0; i < rows; ++i) {
    const station: number = i === rows - 1 ? end : first + pitch * i;
    if (
      station < minY ||
      station > maxY ||
      AutoMovieCoreLoftCapSource.at(chain, station) !== null
    ) {
      sampleRowFallback(i, station);
      continue;
    }

    while (lo < lastSpan && layers[lo + 1]!.y <= station) ++lo;
    while (lo > 0 && layers[lo]!.y > station) --lo;
    const hi: number = lo + 1;
    const a: IAutoMovieLoftChain.ILayer = layers[lo]!;
    const b: IAutoMovieLoftChain.ILayer = layers[hi]!;
    const frameRes: ReturnType<typeof AutoMovieCoreLoftFrameSource.frame> =
      AutoMovieCoreLoftFrameSource.frame(chain, station, lo, hi);
    if (!frameRes.success) {
      sampleRowFallback(i, station);
      continue;
    }
    const frame: IAutoMovieLoftSectionFrame = frameRes.value;
    const ox: number = frame.origin[0];
    const oy: number = frame.origin[1];
    const oz: number = frame.origin[2];
    const ux: number = frame.u[0];
    const uy: number = frame.u[1];
    const uz: number = frame.u[2];
    const vx: number = frame.v[0];
    const vy: number = frame.v[1];
    const vz: number = frame.v[2];

    const source: IAutoMovieLoftCoefficientSource.IControls | null =
      AutoMovieCoreLoftCoefficientSource.controls(chain, station);
    const totalControls: number = 2 * order;
    if (source !== null) {
      const weights: readonly number[] =
        AutoMovieCoreLoftCoefficientSource.weights(source, 0);
      for (let k: number = 0; k < totalControls; ++k) {
        rowC[k] = AutoMovieCoreStationHermite.component(
          source.a,
          source.b,
          weights,
          k,
        );
      }
    } else {
      const spanH: number = b.y - a.y;
      const u: number = Math.min(1, Math.max(0, (station - a.y) / spanH));
      const aCoef: readonly number[] = a.coefficients;
      const aSlope: readonly number[] = a.slopes;
      const bCoef: readonly number[] = b.coefficients;
      const bSlope: readonly number[] = b.slopes;
      const aCurv: readonly number[] | undefined = a.curvatures;
      const bCurv: readonly number[] | undefined = b.curvatures;
      if (aCurv !== undefined && bCurv !== undefined) {
        const w: number[] = AutoMovieCoreStationHermite.weights(
          u,
          spanH,
          0,
          true,
        );
        const w0s: number = w[0]!;
        const w1s: number = w[1]!;
        const w2s: number = w[2]!;
        const w3s: number = w[3]!;
        const w4s: number = w[4]!;
        const w5s: number = w[5]!;
        for (let k: number = 0; k < totalControls; ++k) {
          rowC[k] =
            w0s * aCoef[k]! +
            w1s * aSlope[k]! +
            w2s * aCurv[k]! +
            w3s * bCurv[k]! +
            w4s * bSlope[k]! +
            w5s * bCoef[k]!;
        }
      } else {
        const u2: number = u * u;
        const u3: number = u2 * u;
        const h00: number = 2 * u3 - 3 * u2 + 1;
        const h10: number = (u3 - 2 * u2 + u) * spanH;
        const h01: number = -2 * u3 + 3 * u2;
        const h11: number = (u3 - u2) * spanH;
        for (let k: number = 0; k < totalControls; ++k) {
          rowC[k] =
            h00 * aCoef[k]! +
            h10 * aSlope[k]! +
            h01 * bCoef[k]! +
            h11 * bSlope[k]!;
        }
      }
    }

    const rowBase: number = i * phaseSamples;
    for (let j: number = 0; j < phaseSamples; ++j) {
      const k0: number = idx0[j]!;
      const k1: number = idx1[j]!;
      const k2: number = idx2[j]!;
      const k3: number = idx3[j]!;
      const b0: number = wt0[j]!;
      const b1: number = wt1[j]!;
      const b2: number = wt2[j]!;
      const b3: number = wt3[j]!;
      const lx: number =
        b0 * rowC[k0]! + b1 * rowC[k1]! + b2 * rowC[k2]! + b3 * rowC[k3]!;
      const lz: number =
        b0 * rowC[order + k0]! +
        b1 * rowC[order + k1]! +
        b2 * rowC[order + k2]! +
        b3 * rowC[order + k3]!;
      const off: number = (rowBase + j) * 3;
      net[off] = ox + lx * ux + lz * vx;
      net[off + 1] = oy + lx * uy + lz * vy;
      net[off + 2] = oz + lx * uz + lz * vz;
    }
  }

  return net;
}
