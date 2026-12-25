import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionSeedTrace,
} from "../../geometry/construction/IAutoMovieConstructionSeedTrace";
import type { IAutoMovieSolidFoot } from "../../geometry/solid/IAutoMovieSolidFoot";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometrySolidJoinOperations from "../../operations/AutoMovieGeometrySolidJoinOperations";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidDomainJet1 } from "../solid-trace/solidDomainJet1";
import type { IConstructionSeedGrid } from "./IConstructionSeedGrid";
import { createConstructionSeedsMeet } from "./createConstructionSeedsMeet";
import { createConstructionSeedsNearest } from "./createConstructionSeedsNearest";
import { emitConstructionSeedTrace } from "./emitConstructionSeedTrace";

type ISolidFootJet = AutoMovieGeometrySolidJoinOperations.ISolidFootJet;
const solidFootOf = AutoMovieGeometrySolidJoinOperations.solidFootOf;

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
  gridCache?: Map<IAutoMovieSolidSurface, IConstructionSeedGrid>,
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
  const warnings: IAutoMovieGeometryError[] = [];
  function observe(
    result: IAutoMovieResult<unknown, IAutoMovieGeometryError, null>,
  ): void {
    if (result.warnings !== undefined) warnings.push(...result.warnings);
    if (!result.success) failure ??= result;
  }
  for (const s of steps) {
    const sampled: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
      part,
      s,
      phase,
    );
    observe(sampled);
    if (!sampled.success) continue;
    const at: ISolidSurfaceJet1 | null = sampled.value;
    if (at === null) continue;
    const p: AutoMovieVector3Tuple = at.p;
    const closest: ReturnType<typeof createConstructionSeedsNearest> =
      guess === null
        ? createConstructionSeedsNearest(host, p, gridCache)
        : { success: true, value: guess };
    observe(closest);
    if (!closest.success) continue;
    const start: [number, number] = closest.value;
    let initialMode: "warm-foot" | "cold-foot" | "coarse" =
      guess === null ? "cold-foot" : "warm-foot";
    let initial: [number, number] = start;
    const footJet: ISolidFootJet = { value: null };
    let sampledFoot = solidFootOf(host, p, start, tolerance, footJet);
    observe(sampledFoot);
    if (sampledFoot.value === null && guess !== null) {
      const cold: ReturnType<typeof createConstructionSeedsNearest> = createConstructionSeedsNearest(
        host,
        p,
        gridCache,
      );
      observe(cold);
      if (cold.success) {
        initial = cold.value;
        initialMode = "cold-foot";
        if (initial[0] !== start[0] || initial[1] !== start[1]) {
          footJet.value = null;
          sampledFoot = solidFootOf(host, p, initial, tolerance, footJet);
          observe(sampledFoot);
        }
      }
    }
    const foot: IAutoMovieSolidFoot.IFoot | null = sampledFoot.value;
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
      at,
      foot !== null ? (footJet.value ?? undefined) : undefined,
    );
    observe(solved);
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
        ...(warnings.length === 0 ? {} : { warnings }),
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
  const outcome: IAutoMovieResult<IAutoMovieSolidIntersection.IInput["seed"] | number, IAutoMovieGeometryError, null> =
    failure ?? { success: true, value: steps.length };
  return warnings.length === 0 ? outcome : { ...outcome, warnings };
}
