import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometrySplineCurve } from "../../../geometry/curve/AutoMovieGeometrySplineCurve";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftPhaseReading } from "../../../geometry/loft/IAutoMovieLoftPhaseReading";
import type { IAutoMovieSolidSurface } from "../../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryLoftChainSamplingOperations from "../../../operations/AutoMovieGeometryLoftChainSamplingOperations";
import * as AutoMovieGeometrySurfaceFrameOperations from "../../../operations/AutoMovieGeometrySurfaceFrameOperations";
import { phase as capPhase } from "../engineLoftCapRead/phase";
import { prepareReliefPhaseStation } from "../engineLoftReliefCompose/prepareReliefPhaseStation";
import { phase as sectionPhase } from "../engineLoftSection/phase";
import type { IPhaseSamplerLocal } from "./IPhaseSamplerLocal";
import { coefficientPhase } from "./coefficientPhase";

const normal = AutoMovieGeometrySurfaceFrameOperations.normal;
const place = AutoMovieGeometrySurfaceFrameOperations.place;
const admitLayerStation = AutoMovieGeometryLoftChainSamplingOperations.admitLayerStation;
const locateLayerBracket = AutoMovieGeometryLoftChainSamplingOperations.locateLayerBracket;
const readLoftChainCoefficients = AutoMovieGeometryLoftChainSamplingOperations.readLoftChainCoefficients;
const readLoftChainFrame = AutoMovieGeometryLoftChainSamplingOperations.readLoftChainFrame;
const readLoftChainLift = AutoMovieGeometryLoftChainSamplingOperations.readLoftChainLift;

/**
 * Prepare a reader of a section's point and phase tangent at a station.
 *
 * A solid surface, a cap, a native section or the coefficient basis answers, in
 * that order.
 */
export function phaseSampler(
  chain: IAutoMovieLoftChain,
  s: number,
): IAutoMovieLoftChain.IPhaseSamplerResult {
  const solid: IAutoMovieLoftChain["solid"] = chain.solid;
  if (solid !== undefined) {
    const admitted: ReturnType<typeof admitLayerStation> = admitLayerStation(
      chain,
      s,
    );
    if (!admitted.success) return admitted;
    const surface: IAutoMovieSolidSurface = solid.surface;
    return {
      success: true,
      value(
        t: number,
      ): IAutoMovieResult<IAutoMovieLoftPhaseReading, IAutoMovieGeometryError, null> {
        const j: ReturnType<typeof surface.jet> = surface.jet(s, t);
        // A surface may lend the same jet to successive phase reads.
        return j.success ? { ...j, value: { p: [...j.value.p], t: [...j.value.v] } } : j;
      },
    };
  }
  const cap: ReturnType<typeof capPhase> = capPhase(chain, s);
  if (!cap.success) return cap;
  if (cap.value !== null) return { ...cap, value: cap.value };
  const admitted: ReturnType<typeof admitLayerStation> = admitLayerStation(
    chain,
    s,
  );
  if (!admitted.success) return admitted;
  const bracket = locateLayerBracket(chain.layers, s);
  const source: ReturnType<typeof sectionPhase> =
    sectionPhase(chain, s, bracket);
  if (!source.success) return source;
  const c: number[] | null =
    source.value === null ? readLoftChainCoefficients(chain, s, bracket) : null;
  const frame = readLoftChainFrame(chain, s, bracket);
  if (!frame.success) return frame;
  const f = frame.value;
  const n: [number, number, number] = normal(f);
  const l: number[] | null = readLoftChainLift(chain, s, bracket);
  const lifted: number[] | null = l === null ? null : [...l, ...l];
  const applyRelief: ReturnType<typeof prepareReliefPhaseStation> =
    prepareReliefPhaseStation(chain.reliefs ?? [], s);
  return { ...source, value(
    t: number,
  ): IAutoMovieResult<IAutoMovieLoftPhaseReading, IAutoMovieGeometryError, null> {
    const at = source.value?.(t);
    if (at?.success === false) return at;
    const local: IPhaseSamplerLocal =
      at === undefined ? coefficientPhase(chain, c!, t) : at.value;
    const p: [number, number, number] = place(f, local.p[0]!, local.p[1]!);
    const dt: [number, number, number] = [0, 0, 0];
    for (let k: number = 0; k < 3; k++)
      dt[k] = f.u[k]! * local.t[0]! + f.v[k]! * local.t[1]!;
    if (lifted !== null) {
      const h: [number, number, number, number] = AutoMovieGeometrySplineCurve.evaluate(
        lifted,
        chain.order,
        t,
      );
      for (let k: number = 0; k < 3; k++) {
        p[k]! += h[0] * n[k]!;
        dt[k]! += h[2] * n[k]!;
      }
    }
    if (applyRelief === null) return { success: true, value: { p, t: dt } };
    const relieved: ReturnType<NonNullable<typeof applyRelief>> = applyRelief({ p, t: dt }, t);
    return relieved.success ? { ...relieved, value: { p, t: dt } } : relieved;
  } };
}
