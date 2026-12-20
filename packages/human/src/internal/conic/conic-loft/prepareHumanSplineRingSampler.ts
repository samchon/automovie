import {
  AutoMovieGeometryLoftCapSource,
  AutoMovieGeometryLoftCoefficientSource,
  AutoMovieGeometryLoftFrameSource,
  AutoMovieGeometryLoftPoint,
  AutoMovieGeometryLoftReliefCompose,
  AutoMovieGeometryLoftSection,
  AutoMovieGeometryLoftSectionNative,
  AutoMovieGeometryLoftViewRead,
  AutoMovieGeometryStationHermite,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieLoftCoefficientSource,
  IAutoMovieLoftRelief,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieResult,
  IAutoMovieViewAxis,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { humanCalibratedSection } from "../../result/humanCalibratedSection";
import type { IHumanSplineRingSampler } from "./IHumanSplineRingSampler";

/**
 * Prepare a fast uniform-phase ring sampler for an `IAutoMovieLoftChain` with
 * exact IEEE-754 parity against `AutoMovieGeometryLoftPoint.sampler`.
 *
 * Precomputes the uniform phase angles and trigonometric/B-spline basis tables
 * once for `phaseCount` uniform phases, snapshotting relief spans at prepare
 * time so un-relieved wall stations never re-read chain metadata:
 * - When `directSource` and `directAxis` are supplied (the direct continuous
 *   view-source path retained by `AutoMovieGeometryViewLoft.create`), solves each
 *   conic chain ring in-place using precomputed `cos/sin` tables
 *   with zero per-phase heap allocations.
 * - For bare uniform periodic cubic B-spline chains without explicit section
 *   sources, evaluates the Hermite control row once into a reusable scratch
 *   buffer and writes world points directly via the precomputed 4-point
 *   periodic B-spline weights.
 * - Apply relief once per new point with a station-bound reader.
 * - Stations inside a cap or on non-admitted sections
 *   fall back cleanly to `AutoMovieGeometryLoftPoint.sampler`.
 */
export function prepareHumanSplineRingSampler(
  chain: IAutoMovieLoftChain,
  phaseCount: number,
  directSource?: IAutoMovieLoftViewSource.ISource,
  directAxis?: IAutoMovieViewAxis.IAxis,
): IHumanSplineRingSampler {
  const twoPi: number = 2 * Math.PI;
  const phaseAngles: Float64Array = new Float64Array(phaseCount);
  for (let j: number = 0; j < phaseCount; ++j)
    phaseAngles[j] = (twoPi * j) / phaseCount;

  const layers: readonly IAutoMovieLoftChain.ILayer[] = chain.layers;
  const layerCount: number = layers.length;
  const reliefs: readonly IAutoMovieLoftRelief[] = chain.reliefs ?? [];
  const reliefStarts: Float64Array = new Float64Array(reliefs.length);
  const reliefEnds: Float64Array = new Float64Array(reliefs.length);
  for (let r: number = 0; r < reliefs.length; ++r) {
    reliefStarts[r] = reliefs[r]!.stations.start;
    reliefEnds[r] = reliefs[r]!.stations.end;
  }

  const hasLayerLift: boolean = layers.some(
    (layer: IAutoMovieLoftChain.ILayer): boolean => layer.lift !== undefined,
  );
  const canBatchDirect: boolean =
    directSource !== undefined &&
    directAxis !== undefined &&
    chain.solid === undefined &&
    layerCount >= 2 &&
    !hasLayerLift;
  const canBatchSpline: boolean =
    !canBatchDirect &&
    chain.basis === "spline" &&
    chain.solid === undefined &&
    !AutoMovieGeometryLoftSection.present(chain) &&
    layerCount >= 2 &&
    !hasLayerLift;

  function hasReliefAt(station: number): boolean {
    for (let r: number = 0; r < reliefStarts.length; ++r) {
      if (station >= reliefStarts[r]! && station <= reliefEnds[r]!) return true;
    }
    return false;
  }

  function finishRing(
    out: Float64Array,
    station: number,
    existingCoarse: Float64Array | undefined,
    stride: number,
  ): Float64Array {
    if (!hasReliefAt(station)) return out;
    const apply: ((
      point: AutoMovieVector3Tuple,
      phase: number,
    ) => IAutoMovieResult<null, IAutoMovieGeometryError>) | null =
      AutoMovieGeometryLoftReliefCompose.preparePointStation(reliefs, station);
    if (apply === null) return out;
    const point: AutoMovieVector3Tuple = [0, 0, 0];
    for (let j: number = 0; j < phaseCount; ++j) {
      // Coarse entries are already in world space with relief applied.
      if (existingCoarse !== undefined && stride > 1 && j % stride === 0)
        continue;
      const offset: number = 3 * j;
      point[0] = out[offset]!;
      point[1] = out[offset + 1]!;
      point[2] = out[offset + 2]!;
      if (!apply(point, phaseAngles[j]!).success)
        return sampleFallback(station, existingCoarse, stride);
      out[offset] = point[0];
      out[offset + 1] = point[1];
      out[offset + 2] = point[2];
    }
    return out;
  }

  function sampleFallback(
    station: number,
    existingCoarse: Float64Array | undefined,
    stride: number,
  ): Float64Array {
    const at: (phase: number) => AutoMovieVector3Tuple = humanCalibratedSection(
      AutoMovieGeometryLoftPoint.sampler(chain, station),
    );
    const out: Float64Array = new Float64Array(3 * phaseCount);
    if (existingCoarse !== undefined && stride > 1) {
      for (let j: number = 0; j < phaseCount; ++j) {
        const off: number = 3 * j;
        if (j % stride === 0) {
          const cOff: number = 3 * (j / stride);
          out[off] = existingCoarse[cOff]!;
          out[off + 1] = existingCoarse[cOff + 1]!;
          out[off + 2] = existingCoarse[cOff + 2]!;
        } else {
          const p: AutoMovieVector3Tuple = at(phaseAngles[j]!);
          out[off] = p[0];
          out[off + 1] = p[1];
          out[off + 2] = p[2];
        }
      }
      return out;
    }
    for (let j: number = 0; j < phaseCount; ++j) {
      const p: AutoMovieVector3Tuple = at(phaseAngles[j]!);
      const off: number = 3 * j;
      out[off] = p[0];
      out[off + 1] = p[1];
      out[off + 2] = p[2];
    }
    return out;
  }

  if (!canBatchDirect && !canBatchSpline) {
    return {
      sample(
        station: number,
        existingCoarse?: Float64Array,
        stride: number = 0,
      ): Float64Array {
        return sampleFallback(station, existingCoarse, stride);
      },
    };
  }

  const minY: number = layers[0]!.y;
  const maxY: number = layers[layerCount - 1]!.y;

  if (canBatchDirect) {
    const source: IAutoMovieLoftViewSource.ISource = directSource!;
    const axis: IAutoMovieViewAxis.IAxis = directAxis!;
    const cosPhi: Float64Array = new Float64Array(phaseCount);
    const sinPhi: Float64Array = new Float64Array(phaseCount);
    for (let j: number = 0; j < phaseCount; ++j) {
      const phi: number = phaseAngles[j]!;
      cosPhi[j] = Math.cos(phi);
      sinPhi[j] = Math.sin(phi);
    }

    return {
      sample(
        station: number,
        existingCoarse?: Float64Array,
        stride: number = 0,
      ): Float64Array {
        if (
          station < minY ||
          station > maxY ||
          AutoMovieGeometryLoftCapSource.at(chain, station) !== null
        ) {
          return sampleFallback(station, existingCoarse, stride);
        }
        const vals: IAutoMovieResult<
          IAutoMovieLoftViewRead.IValues,
          IAutoMovieGeometryError,
          null
        > = AutoMovieGeometryLoftViewRead.values(source, station);
        if (!vals.success)
          return sampleFallback(station, existingCoarse, stride);
        const secRes: IAutoMovieResult<
          IAutoMovieViewChain.ISection,
          IAutoMovieGeometryError,
          null
        > = AutoMovieGeometryLoftSectionNative.chain(vals.value);
        if (
          !secRes.success ||
          secRes.value.fault !== null ||
          secRes.value.arcs.length === 0
        ) {
          return sampleFallback(station, existingCoarse, stride);
        }
        const arcs: readonly IAutoMovieViewChain.IArc[] = secRes.value.arcs;
        const arcCount: number = arcs.length;
        const firstPhase: number = arcs[0]!.span[0];
        const frame: IAutoMovieLoftSectionFrame = axis.at(station);
        const ox: number = frame.origin[0];
        const oy: number = frame.origin[1];
        const oz: number = frame.origin[2];
        const ux: number = frame.u[0];
        const uy: number = frame.u[1];
        const uz: number = frame.u[2];
        const vx: number = frame.v[0];
        const vy: number = frame.v[1];
        const vz: number = frame.v[2];
        const out: Float64Array = new Float64Array(3 * phaseCount);
        const useStride: boolean = existingCoarse !== undefined && stride > 1;
        // The native point reader solves at the phase wrapped into the
        // section's own turn. At a relief window even a rounding change in
        // this reduction can perturb a downstream intersection seed.
        const relieved: boolean = hasReliefAt(station);
        let cursor: number = 0;

        for (let j: number = 0; j < phaseCount; ++j) {
          const off: number = 3 * j;
          if (useStride && j % stride === 0) {
            const cOff: number = 3 * (j / stride);
            out[off] = existingCoarse![cOff]!;
            out[off + 1] = existingCoarse![cOff + 1]!;
            out[off + 2] = existingCoarse![cOff + 2]!;
            continue;
          }
          const phi: number = phaseAngles[j]!;
          let offset: number = (phi - firstPhase) % twoPi;
          if (offset < 0) offset += twoPi;
          const p: number = firstPhase + offset;
          let index: number = cursor;
          if (
            !(
              arcs[index]!.span[0] <= p &&
              (index + 1 === arcCount || p < arcs[index + 1]!.span[0])
            )
          ) {
            if (
              index + 1 < arcCount &&
              arcs[index + 1]!.span[0] <= p &&
              (index + 2 === arcCount || p < arcs[index + 2]!.span[0])
            ) {
              index += 1;
            } else {
              let lo: number = 0;
              let hi: number = arcCount - 1;
              while (lo < hi) {
                const mid: number = (lo + hi + 1) >> 1;
                if (arcs[mid]!.span[0] <= p) lo = mid;
                else hi = mid - 1;
              }
              index = lo;
            }
            cursor = index;
          }
          const arc: IAutoMovieViewChain.IArc = arcs[index]!;
          if (p > arc.span[1])
            return sampleFallback(station, existingCoarse, stride);
          const wrapped: boolean = relieved && p !== phi;
          const dx: number = wrapped ? Math.cos(p) : cosPhi[j]!;
          const dy: number = wrapped ? Math.sin(p) : sinPhi[j]!;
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
              const q: number =
                -0.5 * (B + (B < 0 ? -1 : 1) * Math.sqrt(disc));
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
          let bestT: number = 0;
          let bestX: number = 0;
          let bestY: number = 0;
          for (let k: number = 0; k < rootCount; ++k) {
            const t: number = k === 0 ? r0 : r1;
            if (t < -1e-12 || t > 1 + 1e-12) continue;
            const clamped: number = Math.min(1, Math.max(0, t));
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
              bestT = clamped;
              bestX = px;
              bestY = py;
              found = true;
            }
          }
          if (!found) return sampleFallback(station, existingCoarse, stride);
          const u: number = 1 - bestT;
          const b0: number = u * u;
          const b1: number = 2 * w * u * bestT;
          const b2: number = bestT * bestT;
          const nx: number = b0 * p0x + b1 * ax + b2 * p2x;
          const ny: number = b0 * p0y + b1 * ay + b2 * p2y;
          const db0: number = -2 * u;
          const db1: number = 2 * w * (u - bestT);
          const db2: number = 2 * bestT;
          const ntx: number = db0 * p0x + db1 * ax + db2 * p2x;
          const nty: number = db0 * p0y + db1 * ay + db2 * p2y;
          if (
            nx * nty - ny * ntx <= 0 ||
            (!(bestX * bestX + bestY * bestY > 0) &&
              Math.hypot(bestX, bestY) <= 0)
          ) {
            return sampleFallback(station, existingCoarse, stride);
          }
          out[off] = ox + bestX * ux + bestY * vx;
          out[off + 1] = oy + bestX * uy + bestY * vy;
          out[off + 2] = oz + bestX * uz + bestY * vz;
        }
        return finishRing(out, station, existingCoarse, stride);
      },
    };
  }

  const order: number = chain.order;
  const idx0: Int32Array = new Int32Array(phaseCount);
  const idx1: Int32Array = new Int32Array(phaseCount);
  const idx2: Int32Array = new Int32Array(phaseCount);
  const idx3: Int32Array = new Int32Array(phaseCount);
  const wt0: Float64Array = new Float64Array(phaseCount);
  const wt1: Float64Array = new Float64Array(phaseCount);
  const wt2: Float64Array = new Float64Array(phaseCount);
  const wt3: Float64Array = new Float64Array(phaseCount);
  for (let j: number = 0; j < phaseCount; ++j) {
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

  const totalControls: number = 2 * order;
  const rowC: Float64Array = new Float64Array(totalControls);
  const lastSpan: number = layerCount - 2;
  let lastLo: number = 0;

  function locateSpan(station: number): number {
    if (station >= layers[lastLo]!.y && station <= layers[lastLo + 1]!.y)
      return lastLo;
    if (
      lastLo < lastSpan &&
      station >= layers[lastLo + 1]!.y &&
      station <= layers[lastLo + 2]!.y
    ) {
      lastLo += 1;
      return lastLo;
    }
    let low: number = 0;
    let high: number = lastSpan;
    while (low < high) {
      const mid: number = (low + high + 1) >> 1;
      if (layers[mid]!.y <= station) low = mid;
      else high = mid - 1;
    }
    lastLo = low;
    return low;
  }

  return {
    sample(
      station: number,
      existingCoarse?: Float64Array,
      stride: number = 0,
    ): Float64Array {
      if (
        station < minY ||
        station > maxY ||
        AutoMovieGeometryLoftCapSource.at(chain, station) !== null
      ) {
        return sampleFallback(station, existingCoarse, stride);
      }

      const lo: number = locateSpan(station);
      const hi: number = lo + 1;
      const frameRes: ReturnType<typeof AutoMovieGeometryLoftFrameSource.frame> =
        AutoMovieGeometryLoftFrameSource.frame(chain, station, lo, hi);
      if (!frameRes.success)
        return sampleFallback(station, existingCoarse, stride);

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
        const a: IAutoMovieLoftChain.ILayer = layers[lo]!;
        const b: IAutoMovieLoftChain.ILayer = layers[hi]!;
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

      const out: Float64Array = new Float64Array(3 * phaseCount);
      const useStride: boolean = existingCoarse !== undefined && stride > 1;
      for (let j: number = 0; j < phaseCount; ++j) {
        const off: number = 3 * j;
        if (useStride && j % stride === 0) {
          const cOff: number = 3 * (j / stride);
          out[off] = existingCoarse![cOff]!;
          out[off + 1] = existingCoarse![cOff + 1]!;
          out[off + 2] = existingCoarse![cOff + 2]!;
          continue;
        }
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
        out[off] = ox + lx * ux + lz * vx;
        out[off + 1] = oy + lx * uy + lz * vy;
        out[off + 2] = oz + lx * uz + lz * vz;
      }
      return finishRing(out, station, existingCoarse, stride);
    },
  };
}
