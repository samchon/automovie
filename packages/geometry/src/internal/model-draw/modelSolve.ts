import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerQueryContext,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelSolve,
  IAutoMovieVector2,
} from "@automovie/interface";

import { bracketedMinimum } from "../numeric-search/bracketedSearch/bracketedMinimum";
import { bracketedRootSearch } from "../numeric-search/bracketedSearch/bracketedRootSearch";
import type { IModelMeasure } from "./IModelMeasure";
import { modelArithmetic } from "./modelArithmetic";
import { outlineLength } from "./outlineLength";

/**
 * Find the size at which a measure has its stated value.
 *
 * The bracket is read at even stations. The first change of sign is closed to the last
 * bit. A change that a jump of the measure makes, and a bracket without any, leave the
 * size of the least miss, which `missed` tells.
 *
 * @param open The size that is looked for, with its own limit.
 */
export function modelSolve(
  law: Solve,
  open: { readonly name: string; readonly unit: AutoMovieModelUnit; readonly limit?: IAutoMovieModelLimit },
  read: (quantity: Quantity) => IModelMeasure,
): IModelMeasure {
  const target: IModelMeasure = modelArithmetic(law.value, read);
  const low: number = end("minimum");
  const high: number = end("maximum");
  if (low > high)
    throw new RangeError(`${open.name} cannot lie between ${low} and ${high}`);
  let failure: unknown;
  if (low === high) {
    const only: IStation | undefined = station(low);
    if (only === undefined) throw failure;
    const accuracy: number =
      ACCURACY * Math.max(Math.abs(target.value), Math.abs(only.value));
    return resultWith(only, accuracy);
  }
  const span: number = high - low;
  // Wide opposite-sign finite brackets can overflow high - low to Infinity.
  const step: number =
    span === Infinity ? high / STATIONS - low / STATIONS : span / STATIONS;
  const stations: (IStation | undefined)[] = Array.from(
    { length: STATIONS + 1 },
    (_, k: number) =>
      station(
        k === 0
          ? low
          : k === STATIONS
            ? high
            : span === Infinity
              ? ((STATIONS - k) / STATIONS) * low + (k / STATIONS) * high
              : low + step * k,
      ),
  );
  const known: IStation[] = stations.filter((here) => here !== undefined);
  if (!known.length) throw failure;
  const accuracy: number = ACCURACY *
    Math.max(Math.abs(target.value), ...known.map(({ value }) => Math.abs(value)));
  for (const [k, here] of stations.entries()) {
    if (here === undefined) continue;
    if (here.miss === 0) return resultWith(here, accuracy);
    const next: IStation | undefined = stations[k + 1];
    if (next === undefined || here.miss > 0 === next.miss > 0) continue;
    const found: IStation | undefined = close(here, next);
    if (found !== undefined && Math.abs(found.miss) <= accuracy)
      return resultWith(found, accuracy);
  }
  const nearest: IStation = known.reduce(closer);
  if (step <= 0) return resultWith(nearest, accuracy);
  const { at } = bracketedMinimum(
    (x: number): number => Math.abs(station(x)?.miss ?? Infinity),
    Math.max(low, nearest.at - step),
    Math.min(high, nearest.at + step),
    minimumWidth(low, high),
    MAX_MINIMUM_ITERATIONS,
  );
  return resultWith(closer(nearest, station(at) ?? nearest), accuracy);

  /** The measure at one size, or nothing where it has none. */
  function station(at: number): IStation | undefined {
    try {
      const { value, unit }: IModelMeasure = taken(at);
      if (
        unit !== undefined &&
        target.unit !== undefined &&
        unit !== target.unit
      )
        throw new RangeError(
          `The measure is in ${unit || "no unit"}, its value in ${target.unit || "no unit"}`,
        );
      return { at, value, miss: value - target.value };
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      failure ??= error;
      return undefined;
    }
  }

  function taken(at: number): IModelMeasure {
    const { measure } = law;
    const own = (quantity: Quantity): IModelMeasure =>
      !quantity.model && quantity.dimension === open.name
        ? { value: at, unit: open.unit }
        : read(quantity);
    if (typeof measure === "number" || !("outline" in measure))
      return modelArithmetic(measure, own);
    const number = (input: Expression, unit: AutoMovieModelUnit): number => {
      const size: IModelMeasure = modelArithmetic(input, own);
      if (size.unit !== undefined && size.unit !== unit)
        throw new RangeError(`An outline reads ${unit}, not ${size.unit || "a ratio"}`);
      return size.value;
    };
    const point = (
      { x, y }: { readonly x: Expression; readonly y: Expression },
    ): IAutoMovieVector2 => ({
      x: number(x, "m"),
      y: number(y, "m"),
    });
    return {
      unit: "m",
      value: outlineLength(
        measure.outline.map(
          (entry): IAutoMovieVector2 | IAutoMovieModelSolve.IArc =>
            "center" in entry
              ? {
                  center: point(entry.center),
                  radii: point(entry.radii),
                  from: number(entry.from, "degrees"),
                  to: number(entry.to, "degrees"),
                }
              : point(entry),
        ),
      ),
    };
  }

  /** One end of the bracket, stated by the law or by the limit of the size. */
  function end(side: "minimum" | "maximum"): number {
    const stated: Expression | undefined = law[side];
    const own: number | string | null = open.limit?.[side] ?? null;
    if (stated === undefined && own === null)
      throw new RangeError(`State the ${side} of ${open.name}, where the search for it ends`);
    const { value, unit }: IModelMeasure = stated !== undefined
      ? modelArithmetic(stated, read)
      : typeof own === "string"
        ? read({ dimension: own })
        : { value: own! };
    if (unit !== undefined && unit !== open.unit)
      throw new RangeError(`The ${side} of ${open.name} is in ${unit || "no unit"}, not in ${open.unit || "no unit"}`);
    return value;
  }

  /** The size between two stations at which the miss changes its sign. */
  function close(a: IStation, b: IStation): IStation | undefined {
    const search = bracketedRootSearch(
      (x: number): number | null => station(x)?.miss ?? null,
      a.at,
      b.at,
      rootWidth(a.at, b.at),
      MAX_ROOT_ITERATIONS,
    );
    return station(search.success ? search.value : search.value.at);
  }

  function resultWith(
    { at: size, value, miss }: IStation,
    limit: number,
  ): IModelMeasure {
    return {
      value: size,
      unit: open.unit,
      ...(Math.abs(miss) <= limit ? {} : {
        missed: `No ${open.name} from ${low} to ${high} gives the measure ${target.value}; the nearest gives ${value}`,
      }),
    };
  }
}

/** A size with the measure that it gives and how far this lies off the stated value. */
interface IStation {
  readonly at: number;
  readonly value: number;
  readonly miss: number;
}

/** The one of two sizes that misses less, and the first of two that miss alike. */
function closer(a: IStation, b: IStation): IStation {
  return Math.abs(b.miss) < Math.abs(a.miss) ? b : a;
}

type Solve = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelSolve>;
type Quantity = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IQuantity>;
type Expression = IAutoMovieCompilerQueryContext.IData<
  IAutoMovieModelDeclaration.IExpression<string>
>;

/** Stretches of the bracket whose ends are read, as the declared law states. */
const STATIONS: number = 16;

/** Share of the greatest measure met by which the value may be missed, as the declared law states. */
const ACCURACY: number = 1e-9;

/** Relative argument width for root closing, leaving margin beyond `ACCURACY`. */
const ROOT_WIDTH_SHARE: number = 1e-13;

/** Deterministic iteration cap for Brent root closing. */
const MAX_ROOT_ITERATIONS: number = 64;

/** Deterministic iteration cap for Brent minimum search. */
const MAX_MINIMUM_ITERATIONS: number = 100;

/** Argument tolerance for root closing derived from `ACCURACY` instead of machine epsilon. */
function rootWidth(a: number, b: number): number {
  return Math.max(
    ROOT_WIDTH_SHARE * Math.max(1, Math.abs(a), Math.abs(b)),
    Number.MIN_VALUE,
  );
}

/** Argument tolerance for minimum search derived from `ACCURACY`. */
function minimumWidth(a: number, b: number): number {
  return Math.max(
    ACCURACY * Math.max(1, Math.abs(a), Math.abs(b)),
    Number.MIN_VALUE,
  );
}
