import type { IAutoMovieLoftChain, IAutoMovieLoftPhaseReading, IAutoMovieLoftSectionFrame, IAutoMovieLoftSectionPhase, IAutoMovieSolidSurface } from "@automovie/interface";
import { AutoMovieEngineLoftCapRead } from "../../../geometry/AutoMovieEngineLoftCapRead";
import { AutoMovieEngineLoftChain } from "../../../geometry/AutoMovieEngineLoftChain";
import { AutoMovieEngineLoftFrame } from "../../../geometry/AutoMovieEngineLoftFrame";
import { AutoMovieEngineLoftReliefCompose } from "../../../geometry/AutoMovieEngineLoftReliefCompose";
import { AutoMovieEngineLoftSection } from "../../../geometry/AutoMovieEngineLoftSection";
import { AutoMovieEngineSplineCurve } from "../../../geometry/AutoMovieEngineSplineCurve";
import { readLoftChainCoefficients, readLoftChainFrame, readLoftChainLift, readLoftChainSection } from "../loftChainSampling";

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
    AutoMovieEngineLoftChain.bracket(chain, s);
    const surface: IAutoMovieSolidSurface = chain.solid.surface;
    return (t: number): IAutoMovieLoftPhaseReading => {
      const j: IAutoMovieSolidSurface.IJet = surface.jet(s, t);
      return { p: j.p, t: j.v };
    };
  }
  const cap: ((phi: number) => IAutoMovieLoftPhaseReading) | null =
    AutoMovieEngineLoftCapRead.phase(chain, s);
  if (cap !== null) return cap;
  const source: ((phi: number) => IAutoMovieLoftSectionPhase) | null =
    AutoMovieEngineLoftSection.phase(chain, s);
  const c: number[] | null =
    source === null ? readLoftChainCoefficients(chain, s) : null;
  const f: IAutoMovieLoftSectionFrame = readLoftChainFrame(chain, s);
  const n: [number, number, number] = AutoMovieEngineLoftFrame.normal(f);
  const l: number[] | null = readLoftChainLift(chain, s);
  const lifted: number[] | null = l === null ? null : [...l, ...l];
  return (
    t: number,
  ): { p: [number, number, number]; t: [number, number, number] } => {
    const local: IPhaseSamplerLocal =
      source === null ? legacyPhase(chain, c!, t) : source(t);
    const p: [number, number, number] = AutoMovieEngineLoftFrame.place(
      f,
      local.p[0]!,
      local.p[1]!,
    );
    const dt: [number, number, number] = [0, 0, 0];
    for (let k: number = 0; k < 3; k++)
      dt[k] = f.u[k]! * local.t[0]! + f.v[k]! * local.t[1]!;
    if (lifted !== null) {
      const h: [number, number, number, number] =
        AutoMovieEngineSplineCurve.evaluate(lifted, chain.order, t);
      for (let k: number = 0; k < 3; k++) {
        p[k]! += h[0] * n[k]!;
        dt[k]! += h[2] * n[k]!;
      }
    }
    AutoMovieEngineLoftReliefCompose.phase(
      { p, t: dt },
      chain.reliefs ?? [],
      s,
      t,
    );
    return { p, t: dt };
  };
}

interface IPhaseSamplerLocal {
  p: readonly number[];
  t: readonly number[];
}

/** Read the coefficient basis value and its first phase derivative. */
function legacyPhase(
  chain: IAutoMovieLoftChain,
  coefficients: number[],
  phase: number,
): ILegacyPhaseResult {
  const q: [number, number, number, number] = readLoftChainSection(
    chain,
    coefficients,
    phase,
  );
  return { p: [q[0], q[1]], t: [q[2], q[3]] };
}

interface ILegacyPhaseResult {
  p: [number, number];
  t: [number, number];
}
