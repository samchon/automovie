import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftPhaseReading,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftSectionPhase,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSplineCurve } from "../../../geometry/AutoMovieEngineSplineCurve";
import { normal } from "../../surface-frame/engineLoftFrame/normal";
import { place } from "../../surface-frame/engineLoftFrame/place";
import { phase as capPhase } from "../engineLoftCapRead/phase";
import { phase as reliefPhase } from "../engineLoftReliefCompose/phase";
import { phase as sectionPhase } from "../engineLoftSection/phase";
import { readLoftChainCoefficients } from "../loftChainSampling/readLoftChainCoefficients";
import { readLoftChainFrame } from "../loftChainSampling/readLoftChainFrame";
import { readLoftChainLayerBracket } from "../loftChainSampling/readLoftChainLayerBracket";
import { readLoftChainLift } from "../loftChainSampling/readLoftChainLift";
import type { IPhaseSamplerLocal } from "./IPhaseSamplerLocal";
import { legacyPhase } from "./legacyPhase";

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
  if (chain.solid !== undefined) {
    readLoftChainLayerBracket(chain, s);
    const surface: IAutoMovieSolidSurface = chain.solid.surface;
    return (t: number): IAutoMovieLoftPhaseReading => {
      const j: IAutoMovieSolidSurface.IJet = surface.jet(s, t);
      return { p: j.p, t: j.v };
    };
  }
  const cap: ((phi: number) => IAutoMovieLoftPhaseReading) | null = capPhase(
    chain,
    s,
  );
  if (cap !== null) return cap;
  const source: ((phi: number) => IAutoMovieLoftSectionPhase) | null =
    sectionPhase(chain, s);
  const c: number[] | null =
    source === null ? readLoftChainCoefficients(chain, s) : null;
  const f: IAutoMovieLoftSectionFrame = readLoftChainFrame(chain, s);
  const n: [number, number, number] = normal(f);
  const l: number[] | null = readLoftChainLift(chain, s);
  const lifted: number[] | null = l === null ? null : [...l, ...l];
  return (
    t: number,
  ): { p: [number, number, number]; t: [number, number, number] } => {
    const local: IPhaseSamplerLocal =
      source === null ? legacyPhase(chain, c!, t) : source(t);
    const p: [number, number, number] = place(f, local.p[0]!, local.p[1]!);
    const dt: [number, number, number] = [0, 0, 0];
    for (let k: number = 0; k < 3; k++)
      dt[k] = f.u[k]! * local.t[0]! + f.v[k]! * local.t[1]!;
    if (lifted !== null) {
      const h: [number, number, number, number] = AutoMovieEngineSplineCurve.evaluate(
        lifted,
        chain.order,
        t,
      );
      for (let k: number = 0; k < 3; k++) {
        p[k]! += h[0] * n[k]!;
        dt[k]! += h[2] * n[k]!;
      }
    }
    reliefPhase({ p, t: dt }, chain.reliefs ?? [], s, t);
    return { p, t: dt };
  };
}
