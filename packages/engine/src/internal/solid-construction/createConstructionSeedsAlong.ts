import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSeedTrace,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidFoot,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { solidDomainJet } from "../solid-trace/solidDomainJet";
import { AutoMovieEngineSolidFoot } from "../../geometry/AutoMovieEngineSolidFoot";
import { createConstructionSeedsMeet } from "./createConstructionSeedsMeet";
import { createConstructionSeedsNearest } from "./createConstructionSeedsNearest";
import { emitConstructionSeedTrace } from "./emitConstructionSeedTrace";

/**
 * Search one station line at `phase` from station `a` to `b`, in mm.
 *
 * One step per layer finds its foot on the host and solves the meeting from
 * it. Returns the first admitted meeting, or the number of local starts
 * tried when none was admitted.
 */
export function createConstructionSeedsAlong(
  a: number,
  b: number,
  phase: number,
  part: IAutoMovieSolidSurface,
  layers: readonly number[],
  host: IAutoMovieSolidSurface,
  face: number,
  tolerance: number,
  trace?: IAutoMovieConstructionSeedTrace.Sink,
): IAutoMovieResult<IAutoMovieSolidIntersection.IInput["seed"] | number, IAutoMovieGeometryError, null> {
  const low: number = Math.min(a, b);
  const high: number = Math.max(a, b);
  const inside: number[] = layers.filter(
    (s: number): boolean => s > low && s < high,
  );
  const steps: number[] =
    a < b ? [a, ...inside, b] : [a, ...inside.reverse(), b];

  let guess: [number, number] | null = null;
  let failure: IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> | null = null;
  for (const s of steps) {
    const sampled: ReturnType<typeof solidDomainJet> = solidDomainJet(part, s, phase);
    if (!sampled.success) {
      failure ??= sampled;
      continue;
    }
    const at: IAutoMovieSolidSurface.IJet | null = sampled.value;
    if (at === null) continue;
    const p: AutoMovieVector3Tuple = at.p;
    const closest: ReturnType<typeof createConstructionSeedsNearest> =
      guess === null
        ? createConstructionSeedsNearest(host, p)
        : { success: true, value: guess };
    if (!closest.success) {
      failure ??= closest;
      continue;
    }
    const start: [number, number] = closest.value;
    let initialMode: "warm-foot" | "cold-foot" | "coarse" =
      guess === null ? "cold-foot" : "warm-foot";
    let initial: [number, number] = start;
    let foot: IAutoMovieSolidFoot.IFoot | null = AutoMovieEngineSolidFoot.of(
      host,
      p,
      start,
      tolerance,
    );
    if (foot === null && guess !== null) {
      const cold: ReturnType<typeof createConstructionSeedsNearest> = createConstructionSeedsNearest(host, p);
      if (!cold.success) failure ??= cold;
      else {
        initial = cold.value;
        initialMode = "cold-foot";
        if (initial[0] !== start[0] || initial[1] !== start[1])
          foot = AutoMovieEngineSolidFoot.of(host, p, initial, tolerance);
      }
    }
    if (foot !== null) guess = [foot.u, foot.v];
    const chart: [number, number] =
      foot === null ? initial : [foot.u, foot.v];
    if (trace !== undefined)
      emitConstructionSeedTrace(trace, {
        kind: "candidate",
        phase,
        start: s,
        chart: [s, chart[0], chart[1]],
        gap: null,
        iteration: 0,
        reason: "start",
        initial: foot === null ? "coarse" : initialMode,
      });
    const solved: ReturnType<typeof createConstructionSeedsMeet> = createConstructionSeedsMeet(
      part,
      host,
      phase,
      [s, chart[0], chart[1]],
      tolerance,
      trace,
    );
    if (!solved.success) failure ??= solved;
    const met: AutoMovieVector3Tuple | null = solved.value;
    const domain: [number, number] | undefined = host.domain;
    if (
      met !== null &&
      met[0] >= low &&
      met[0] <= high &&
      (domain === undefined || (met[1] >= domain[0] && met[1] <= domain[1]))
    ) {
      if (trace !== undefined)
        emitConstructionSeedTrace(trace, {
          kind: "candidate",
          phase,
          start: s,
          chart: [...met],
          gap: null,
          iteration: null,
          reason: "converged",
        });
      return {
        success: true,
        value: { phi: phase, s: met[0], y: met[1], theta: met[2], face },
      };
    }
    if (trace !== undefined)
      emitConstructionSeedTrace(trace, {
        kind: "candidate",
        phase,
        start: s,
        chart: met === null ? null : [...met],
        gap: null,
        iteration: null,
        reason: met === null ? "candidate-failed" : "outside-admission",
      });
  }
  return failure ?? { success: true, value: steps.length };
}
