import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometrySplineCurve } from "../../geometry/curve/AutoMovieGeometrySplineCurve";
import type {
  IAutoMovieSolidIntersection,
  IAutoMovieSolidJoin,
} from "@automovie/interface";

import type { IRealizationProfiler } from "../solid-construction/IRealizationProfiler";
import { solidIntersectionTrace } from "../solid-trace/solidIntersectionTrace";
import type { ISolidJoinComposeScope } from "./ISolidJoinComposeScope";
import { SOLID_JOIN_CLAMP_LEAST } from "./SOLID_JOIN_CLAMP_LEAST";
import { SOLID_JOIN_CLAMP_SHRINK } from "./SOLID_JOIN_CLAMP_SHRINK";
import { SOLID_JOIN_CLAMP_SPREAD } from "./SOLID_JOIN_CLAMP_SPREAD";
import { SOLID_JOIN_CLAMP_STEPS } from "./SOLID_JOIN_CLAMP_STEPS";

const positiveModulo = AutoMovieGeometryMath.positiveModulo;

export function solidJoinClampCreate(
  input: IAutoMovieSolidJoin.IInput,
  compose: (
    input: IAutoMovieSolidJoin.IInput,
    scope: ISolidJoinComposeScope,
  ) => IAutoMovieSolidJoin.IResult,
  profiler?: IRealizationProfiler,
  family?: string,
  op: "merge" | "diff" = "merge",
  scope?: ISolidJoinComposeScope,
): IAutoMovieSolidJoin.IResult {
  const hostName: string =
    "type" in input.host
      ? input.host.type === "atlas"
        ? input.host.atlas.name
        : input.host.surface.name
      : input.host.name;
  const owner: string = family ?? `${input.part.name}.${hostName}`;
  const traced: IAutoMovieSolidIntersection.IResult =
    input.curve !== undefined
      ? { curve: input.curve, diagnostics: [] }
      : profiler === undefined
        ? solidIntersectionTrace(input)
        : ((): IAutoMovieSolidIntersection.IResult => {
            profiler.record.counters.traceCalls += 1;
            profiler.family(owner, op).traceCalls += 1;
            return profiler.measure(
              `${op}.trace`,
              owner,
              op,
              (): IAutoMovieSolidIntersection.IResult =>
                solidIntersectionTrace(input),
            );
          })();
  const curve: IAutoMovieSolidIntersection.ICurve | null = traced.curve;
  const width: IAutoMovieSolidJoin.IPartWidth = input.width.part;
  const part: ((t: number) => number) | null =
    typeof width === "function"
      ? (t: number): number => width.call(input.width, t)
      : width.type === "sampled"
        ? (t: number): number => width.width(t)
        : null;
  const ownedScope: ISolidJoinComposeScope | undefined =
    scope === undefined
      ? {
          active: true,
          curvePoints: new Map(),
          columns: new Map(),
          towardSides: new Map(),
          contacts: new Map(),
        }
      : undefined;
  const activeScope: ISolidJoinComposeScope =
    ownedScope !== undefined ? ownedScope : scope!;
  const previous = activeScope.ribbons;
  try {
    if (curve === null || part === null) return compose(input, activeScope);
    activeScope.ribbons = new Map();
    const n: number = curve.points.length;
    const start: number = curve.points[0]!.t;
    const reach: number = Math.max(2, Math.round(n / SOLID_JOIN_CLAMP_SPREAD));
    const factors: number[] = new Array<number>(n).fill(1);
    activeScope.columns.clear();
    let result: IAutoMovieSolidJoin.IResult = compose(
      { ...input, curve },
      activeScope,
    );
    for (
      let step: number = 0;
      step < SOLID_JOIN_CLAMP_STEPS && result.join === null;
      ++step
    ) {
      const faults: number[] = result.faults ?? [];
      if (faults.length === 0) return result;
      if (profiler !== undefined) {
        profiler.record.counters.clampSteps += 1;
        profiler.family(owner, op).clampSteps += 1;
      }
      const cut: number[] = new Array<number>(n).fill(1);
      for (const f of faults)
        for (let k: number = -reach; k <= reach; ++k) {
          const at: number = positiveModulo(f + k, n);
          const weight: number =
            (1 + Math.cos((Math.PI * k) / (reach + 1))) / 2;
          cut[at] = Math.min(
            cut[at]!,
            1 - (1 - SOLID_JOIN_CLAMP_SHRINK) * weight,
          );
        }
      for (let k: number = 0; k < n; ++k) factors[k] = factors[k]! * cut[k]!;
      if (factors.some((x: number): boolean => x < SOLID_JOIN_CLAMP_LEAST))
        return result;
      const coefficients: number[] = AutoMovieGeometrySplineCurve.interpolate(
        factors.map((x: number): [number, number] => [x, 0]),
      );
      // The part, host and lean read the same spline in succession. Only
      // its coefficients are fixed. Both borrowed width laws still run.
      let lastT: number | undefined;
      let lastFactor: number = 0;
      function factor(t: number): number {
        if (!Object.is(lastT, t)) {
          lastFactor =
            AutoMovieGeometrySplineCurve.evaluate(coefficients, n, t - start)[0];
          lastT = t;
        }
        return lastFactor;
      }
      activeScope.columns.clear();
      result = compose(
        {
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
        },
        activeScope,
      );
    }
    return result;
  } finally {
    activeScope.ribbons = previous;
    if (ownedScope !== undefined) {
      ownedScope.active = false;
      ownedScope.part = undefined;
      ownedScope.host = undefined;
      ownedScope.curve = undefined;
      ownedScope.keep = undefined;
      ownedScope.toward = undefined;
      ownedScope.curvePoints.clear();
      ownedScope.columns.clear();
      ownedScope.towardSides?.clear();
      ownedScope.contacts?.clear();
    }
  }
}
