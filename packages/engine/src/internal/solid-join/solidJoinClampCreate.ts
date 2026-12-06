import type { IAutoMovieSolidIntersection, IAutoMovieSolidJoin } from "@automovie/interface";

import { AutoMovieEngineSplineCurve } from "../../geometry/AutoMovieEngineSplineCurve";
import { solidIntersectionTrace } from "../solid-trace/solidIntersectionTrace";
import { SOLID_JOIN_CLAMP_LEAST } from "./SOLID_JOIN_CLAMP_LEAST";
import { SOLID_JOIN_CLAMP_SHRINK } from "./SOLID_JOIN_CLAMP_SHRINK";
import { SOLID_JOIN_CLAMP_SPREAD } from "./SOLID_JOIN_CLAMP_SPREAD";
import { SOLID_JOIN_CLAMP_STEPS } from "./SOLID_JOIN_CLAMP_STEPS";

export function solidJoinClampCreate(
  input: IAutoMovieSolidJoin.IInput,
  compose: (input: IAutoMovieSolidJoin.IInput) => IAutoMovieSolidJoin.IResult,
): IAutoMovieSolidJoin.IResult {
  const traced: IAutoMovieSolidIntersection.IResult =
    input.curve !== undefined
      ? { curve: input.curve, diagnostics: [] }
      : solidIntersectionTrace(input);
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
  const reach: number = Math.max(2, Math.round(n / SOLID_JOIN_CLAMP_SPREAD));
  const factors: number[] = new Array<number>(n).fill(1);
  let result: IAutoMovieSolidJoin.IResult = compose({ ...input, curve });
  for (let step: number = 0; step < SOLID_JOIN_CLAMP_STEPS && result.join === null; ++step) {
    const faults: number[] = result.faults ?? [];
    if (faults.length === 0) return result;
    const cut: number[] = new Array<number>(n).fill(1);
    for (const f of faults)
      for (let k: number = -reach; k <= reach; ++k) {
        const at: number = (((f + k) % n) + n) % n;
        const weight: number =
          (1 + Math.cos((Math.PI * k) / (reach + 1))) / 2;
        cut[at] = Math.min(cut[at]!, 1 - (1 - SOLID_JOIN_CLAMP_SHRINK) * weight);
      }
    for (let k: number = 0; k < n; ++k) factors[k] = factors[k]! * cut[k]!;
    if (factors.some((x: number): boolean => x < SOLID_JOIN_CLAMP_LEAST)) return result;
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
