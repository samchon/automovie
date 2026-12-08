import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftPhaseReading,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftSectionPhase,
} from "@automovie/interface";

import { AutoMovieEngineSplineCurve } from "../../../geometry/AutoMovieEngineSplineCurve";
import { normal } from "../../surface-frame/engineLoftFrame/normal";
import { place } from "../../surface-frame/engineLoftFrame/place";
import { phase as capPhase } from "../engineLoftCapRead/phase";
import { point as reliefPoint } from "../engineLoftReliefCompose/point";
import { phase as sectionPhase } from "../engineLoftSection/phase";
import { readLoftChainCoefficients } from "../loftChainSampling/readLoftChainCoefficients";
import { readLoftChainFrame } from "../loftChainSampling/readLoftChainFrame";
import { readLoftChainLift } from "../loftChainSampling/readLoftChainLift";
import { readLoftChainSection } from "../loftChainSampling/readLoftChainSection";

/** Sampler that combines the section and lift rows whole, once. */
export function whole(
  chain: IAutoMovieLoftChain,
  s: number,
): (t: number) => [number, number, number] {
  const cap: ((phi: number) => IAutoMovieLoftPhaseReading) | null = capPhase(
    chain,
    s,
  );
  if (cap !== null) return (t: number): [number, number, number] => cap(t).p;
  const source: ((phi: number) => IAutoMovieLoftSectionPhase) | null =
    sectionPhase(chain, s);
  const c: number[] | null =
    source === null ? readLoftChainCoefficients(chain, s) : null;
  const f: IAutoMovieLoftSectionFrame = readLoftChainFrame(chain, s);

  // A lifted section leaves its plane along the frame normal by the
  // spline of its lift values, evaluated as the x block of a section
  // whose z block repeats it.
  const l: number[] | null = readLoftChainLift(chain, s);
  const lifted: number[] | null = l === null ? null : [...l, ...l];
  const n: [number, number, number] = normal(f);

  return (t: number): [number, number, number] => {
    const p: readonly number[] =
      source === null ? readLoftChainSection(chain, c!, t) : source(t).p;
    const q: [number, number, number] = place(f, p[0]!, p[1]!);
    if (lifted !== null) {
      const h: number = AutoMovieEngineSplineCurve.evaluate(
        lifted,
        chain.order,
        t,
      )[0];
      for (let k: number = 0; k < 3; k++) q[k]! += h * n[k]!;
    }
    reliefPoint(q, chain.reliefs ?? [], s, t);
    return q;
  };
}
