import type {
  IAutoMovieSolidIntersection,
  IAutoMovieSolidJoin,
} from "@automovie/interface";

import { AutoMovieEngineSolidIntersection } from "./AutoMovieEngineSolidIntersection";
import { AutoMovieEngineSplineCurve } from "./AutoMovieEngineSplineCurve";

/**
 * A join whose chords give way where they do not fit: the curve is traced once,
 * and while the join is refused at named places both chords shrink there by one
 * factor round the loop, spread by a raised cosine so it stays smooth. A rail
 * that leans along its part's station lines leans by the same factor less, as a
 * narrow rail needs no lean and a swinging one crosses itself. It is the clamped
 * overlap of a bevel, along the curve instead of per edge.
 */
export namespace AutoMovieEngineSolidJoinClamp {
  /**
   * Compose the join at the widest chords that stand.
   *
   * @param input The join's input; its widths are the widest.
   * @param compose Composes a join at given widths, with the places it fails.
   * @returns The join, or the last refusal where it names no place, a factor
   *   falls under `LEAST`, or `STEPS` shrinkings do not settle it.
   */
  export function create(
    input: IAutoMovieSolidJoin.IInput,
    compose: (input: IAutoMovieSolidJoin.IInput) => IAutoMovieSolidJoin.IResult,
  ): IAutoMovieSolidJoin.IResult {
    const traced: IAutoMovieSolidIntersection.IResult =
      input.curve !== undefined
        ? { curve: input.curve, diagnostics: [] }
        : AutoMovieEngineSolidIntersection.trace(input);
    const curve: IAutoMovieSolidIntersection.ICurve | null = traced.curve;
    const width: IAutoMovieSolidJoin.IPartWidth = input.width.part;
    const part: ((t: number) => number) | null =
      typeof width === "function"
        ? (t: number): number => width.call(input.width, t)
        : width.type === "sampled"
          ? (t: number): number => width.width(t)
          : null;
    if (curve === null || part === null) return compose(input);
    const n: number = curve.points.length;
    const start: number = curve.points[0]!.t;
    const reach: number = Math.max(2, Math.round(n / SPREAD));
    const factors: number[] = new Array<number>(n).fill(1);
    let result: IAutoMovieSolidJoin.IResult = compose({ ...input, curve });
    for (let step: number = 0; step < STEPS && result.join === null; ++step) {
      const faults: number[] = result.faults ?? [];
      if (faults.length === 0) return result;
      const cut: number[] = new Array<number>(n).fill(1);
      for (const f of faults)
        for (let k: number = -reach; k <= reach; ++k) {
          const at: number = (((f + k) % n) + n) % n;
          const weight: number =
            (1 + Math.cos((Math.PI * k) / (reach + 1))) / 2;
          cut[at] = Math.min(cut[at]!, 1 - (1 - SHRINK) * weight);
        }
      for (let k: number = 0; k < n; ++k) factors[k] = factors[k]! * cut[k]!;
      if (factors.some((x: number): boolean => x < LEAST)) return result;
      const coefficients: number[] = AutoMovieEngineSplineCurve.interpolate(
        factors.map((x: number): [number, number] => [x, 0]),
      );
      function factor(t: number): number {
        return AutoMovieEngineSplineCurve.evaluate(
          coefficients,
          n,
          t - start,
        )[0];
      }
      result = compose({
        ...input,
        curve,
        width: {
          part: {
            type: "sampled",
            width: (t: number): number => part(t) * factor(t),
          },
          host: (t: number): number => input.width.host(t) * factor(t),
          lean: factor,
        },
      });
    }
    return result;
  }

  /** How much one shrinking takes at a failing place. */
  const SHRINK: number = 0.8;

  /** The least factor a chord may fall to. */
  const LEAST: number = 0.1;

  /** The shrinkings tried. */
  const STEPS: number = 60;

  /** The share of the loop a shrinking spreads over to either side, as its inverse. */
  const SPREAD: number = 16;
}
