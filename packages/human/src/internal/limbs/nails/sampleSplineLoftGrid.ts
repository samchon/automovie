import {
  AutoMovieGeometryLoftCapSource,
  AutoMovieGeometryLoftCoefficientSource,
  AutoMovieGeometryLoftFrameSource,
  AutoMovieGeometryStationHermite,
} from "@automovie/geometry";
import { AutoMovieCoreLoftPoint, AutoMovieCoreLoftSection } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieLoftCoefficientSource,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftViewSource,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanCalibratedSection } from "../../result/humanCalibratedSection";
import { prepareHumanNailRing } from "./prepareHumanNailRing";

/**
 * Sample a uniform `rows x phaseSamples` distal digit skin grid from a loft
 * chain directly into a contiguous `Float64Array(rows * phaseSamples * 3)`.
 *
 * Accelerates both canonical pre-nail loft forms with zero per-sample heap
 * allocations while preserving machine-precision parity with
 * `AutoMovieCoreLoftPoint.sampler`:
 * 1. Native-source view chains (`chain.nativeSource?.kind === "view"` without
 *    section spans, endpoint overrides, lifts, or reliefs): precomputes
 *    `(cosPhi, sinPhi)` once across the shared `phaseSamples` ring and sweeps
 *    every station's conic chain with a monotone O(K + P) arc cursor and
 *    shared core ring reader.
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

  // Fast path 1: native-source view chain.
  const canBatchNative: boolean =
    bareStructure &&
    chain.nativeSource !== undefined &&
    chain.nativeSource.kind === "view" &&
    (chain.sectionSpans === undefined || chain.sectionSpans.length === 0);

  if (canBatchNative) {
    const viewSource: IAutoMovieLoftViewSource.ISource =
      chain.nativeSource!.data;
    const write: (
      row: number,
      station: number,
      frame: IAutoMovieLoftSectionFrame,
    ) => boolean = prepareHumanNailRing(viewSource, phaseAngles, net);
    let lo: number = 0;
    for (let i: number = 0; i < rows; ++i) {
      const station: number = i === rows - 1 ? end : first + pitch * i;
      if (
        station < minY ||
        station > maxY ||
        AutoMovieGeometryLoftCapSource.at(chain, station) !== null
      ) {
        sampleRowFallback(i, station);
        continue;
      }
      while (lo < lastSpan && layers[lo + 1]!.y <= station) ++lo;
      while (lo > 0 && layers[lo]!.y > station) --lo;
      const hi: number = lo + 1;
      const frameRes: IAutoMovieResult<
        IAutoMovieLoftSectionFrame,
        IAutoMovieGeometryError,
        null
      > = AutoMovieGeometryLoftFrameSource.frame(chain, station, lo, hi);
      if (!frameRes.success) {
        sampleRowFallback(i, station);
        continue;
      }
      if (!write(i, station, frameRes.value)) sampleRowFallback(i, station);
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
      AutoMovieGeometryLoftCapSource.at(chain, station) !== null
    ) {
      sampleRowFallback(i, station);
      continue;
    }

    while (lo < lastSpan && layers[lo + 1]!.y <= station) ++lo;
    while (lo > 0 && layers[lo]!.y > station) --lo;
    const hi: number = lo + 1;
    const a: IAutoMovieLoftChain.ILayer = layers[lo]!;
    const b: IAutoMovieLoftChain.ILayer = layers[hi]!;
    const frameRes: IAutoMovieResult<
      IAutoMovieLoftSectionFrame,
      IAutoMovieGeometryError,
      null
    > = AutoMovieGeometryLoftFrameSource.frame(chain, station, lo, hi);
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
      AutoMovieGeometryLoftCoefficientSource.controls(chain, station);
    const totalControls: number = 2 * order;
    if (source !== null) {
      const weights: readonly number[] =
        AutoMovieGeometryLoftCoefficientSource.weights(source, 0);
      for (let k: number = 0; k < totalControls; ++k) {
        rowC[k] = AutoMovieGeometryStationHermite.component(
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
        const w: number[] = AutoMovieGeometryStationHermite.weights(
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
