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
import type { IOutlineRun } from "./IOutlineRun";
import { meetingPoint } from "./meetingPoint";
import { modelArithmetic } from "./modelArithmetic";
import { modelBound } from "./modelBound";
import { orderedMeasure } from "./orderedMeasure";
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
  const cachedReads: Map<string, IModelMeasure> = new Map();
  const readCached = (quantity: Quantity): IModelMeasure => {
    if (quantity.model) return read(quantity);
    const dim: string = quantity.dimension;
    const known: IModelMeasure | undefined = cachedReads.get(dim);
    if (known !== undefined) return known;
    const measured: IModelMeasure = read(quantity);
    cachedReads.set(dim, measured);
    return measured;
  };
  const target: IModelMeasure = modelArithmetic(law.value, readCached);
  const lowEnd: IModelMeasure = end("minimum");
  const highEnd: IModelMeasure = end("maximum");
  let low: number = lowEnd.value;
  let high: number = highEnd.value;
  if (low > high) {
    const meeting: number | undefined = meetingPoint(lowEnd, highEnd);
    if (meeting === undefined)
      throw new RangeError(`${open.name} cannot lie between ${low} and ${high}`);
    low = meeting;
    high = meeting;
  }
  let failure: unknown;
  const fixedOutline: readonly (IAutoMovieVector2 | IAutoMovieModelSolve.IArc | null)[] | null =
    typeof law.measure === "object" && "outline" in law.measure
      ? law.measure.outline.map((entry) =>
          outlineEntryMentions(entry, open.name) ? null : evaluateOutlineEntry(entry, readCached),
        )
      : null;
  /** The length of each arc that does not read the size, kept by the first measure of it. */
  const fixedArcs: Map<IAutoMovieModelSolve.IArc, IOutlineRun | undefined> = new Map();
  for (const entry of fixedOutline ?? [])
    if (entry !== null && "center" in entry) fixedArcs.set(entry, undefined);
  const readStations: Map<number, IStation | undefined> = new Map();
  const foldedMeasure: FoldedExpr | null =
    fixedOutline === null ? foldExpression(law.measure as Expression, open.name, readCached) : null;
  if (low === high) {
    const only: IStation | undefined = station(low);
    if (only === undefined) throw failure;
    const accuracy: number =
      ACCURACY * Math.max(Math.abs(target.value), Math.abs(only.value));
    return resultWith(only, accuracy);
  }
  if (foldedMeasure !== null) {
    const linear = tryAffineSolve(foldedMeasure);
    if (linear !== undefined) return linear;
  }
  const span: number = high - low;
  // Wide opposite-sign finite brackets can overflow high - low to Infinity.
  const step: number =
    span === Infinity ? high / STATIONS - low / STATIONS : span / STATIONS;
  const place = (k: number): number =>
    k === 0
      ? low
      : k === STATIONS
        ? high
        : span === Infinity
          ? ((STATIONS - k) / STATIONS) * low + (k / STATIONS) * high
          : low + step * k;
  // Read the stations in order. The first exact one, or the first change of sign that closes within
  // the accuracy of the measures read so far, is certified, because more stations only loosen it.
  // A jump, or a crossing that only the whole bracket accepts, reads every station.
  const stations: (IStation | undefined)[] = [];
  let greatest: number = Math.abs(target.value);
  let early: boolean = true;
  for (let k: number = 0; k <= STATIONS; ++k) {
    const here: IStation | undefined = station(place(k));
    stations.push(here);
    if (here === undefined) continue;
    greatest = Math.max(greatest, Math.abs(here.value));
    if (!early) continue;
    const before: IStation | undefined = stations[k - 1];
    if (before !== undefined && before.miss > 0 !== here.miss > 0) {
      const found: IStation | undefined = close(before, here, ACCURACY * greatest);
      if (found !== undefined && Math.abs(found.miss) <= ACCURACY * greatest)
        return resultWith(found, ACCURACY * greatest);
      early = false;
    } else if (here.miss === 0) return resultWith(here, ACCURACY * greatest);
  }
  const known: IStation[] = stations.filter((here) => here !== undefined);
  if (!known.length) throw failure;
  const accuracy: number = ACCURACY *
    Math.max(Math.abs(target.value), ...known.map(({ value }) => Math.abs(value)));
  for (const [k, here] of stations.entries()) {
    if (here === undefined) continue;
    if (here.miss === 0) return resultWith(here, accuracy);
    const next: IStation | undefined = stations[k + 1];
    if (next === undefined || here.miss > 0 === next.miss > 0) continue;
    const found: IStation | undefined = close(here, next, accuracy);
    if (found !== undefined && Math.abs(found.miss) <= accuracy)
      return resultWith(found, accuracy);
  }
  const nearest: IStation = known.reduce(closer);
  if (step <= 0) return resultWith(nearest, accuracy);
  let lastMin: IStation | undefined;
  const { at } = bracketedMinimum(
    (x: number): number => {
      const s = station(x);
      if (s !== undefined) lastMin = s;
      return Math.abs(s?.miss ?? Infinity);
    },
    Math.max(low, nearest.at - step),
    Math.min(high, nearest.at + step),
    minimumWidth(low, high),
    MAX_MINIMUM_ITERATIONS,
  );
  const atMin: IStation | undefined =
    lastMin?.at === at ? lastMin : station(at);
  return resultWith(closer(nearest, atMin ?? nearest), accuracy);

  function tryAffineSolve(folded: FoldedExpr): IModelMeasure | undefined {
    if (!folded.affine) return undefined;
    if (!folded.dependent) {
      const only: IStation | undefined = station(low);
      if (only === undefined) return undefined;
      const limit: number =
        ACCURACY * Math.max(Math.abs(target.value), Math.abs(only.value));
      return resultWith(only, limit);
    }
    const coeffs: readonly [number, number] | null = extractAffine(folded);
    if (coeffs !== null) {
      const [slope, intercept] = coeffs;
      if (slope === 0) {
        const endLow: IStation | undefined = station(low);
        const endHigh: IStation | undefined = station(high);
        if (endLow === undefined || endHigh === undefined || endLow.value !== endHigh.value)
          return undefined;
        const limit: number =
          ACCURACY * Math.max(Math.abs(target.value), Math.abs(endLow.value));
        return resultWith(endLow, limit);
      }
      const delta: number = target.value - intercept;
      // Difference or quotient of wide affine coefficients can overflow binary64.
      if (Math.abs(delta) < Infinity) {
        const raw: number = delta / slope;
        if (Math.abs(raw) < Infinity) {
          const guess: number = Math.max(low, Math.min(high, raw));
          const sGuess: IStation | undefined = station(guess);
          if (sGuess !== undefined) {
            const limit: number =
              ACCURACY * Math.max(Math.abs(target.value), Math.abs(sGuess.value));
            if (Math.abs(sGuess.miss) <= limit) return resultWith(sGuess, limit);
            const stepFix: number = sGuess.miss / slope;
            if (Math.abs(stepFix) < Infinity) {
              const refined: number = Math.max(low, Math.min(high, guess - stepFix));
              if (refined !== guess) {
                const sRefined: IStation | undefined = station(refined);
                if (sRefined !== undefined) {
                  const best: IStation = closer(sGuess, sRefined);
                  const bestLimit: number =
                    ACCURACY * Math.max(Math.abs(target.value), Math.abs(best.value));
                  return resultWith(best, bestLimit);
                }
              }
            }
            return resultWith(sGuess, limit);
          }
        }
      }
    }
    const spanWide: boolean = high - low === Infinity;
    const x0: number = spanWide ? (low <= 0 && high >= 0 ? 0 : low) : low;
    const x1: number = spanWide
      ? (x0 === 0 ? (high >= 1 ? 1 : high) : 0)
      : high;
    const s0: IStation | undefined = station(x0);
    const s1: IStation | undefined = station(x1);
    if (s0 === undefined || s1 === undefined) return undefined;
    const limit: number =
      ACCURACY * Math.max(Math.abs(target.value), Math.abs(s0.value), Math.abs(s1.value));
    if (s0.miss === 0 && x0 >= low && x0 <= high) return resultWith(s0, limit);
    if (s1.miss === 0 && x1 >= low && x1 <= high) return resultWith(s1, limit);
    const dx: number = x1 - x0;
    const dy: number = s1.value - s0.value;
    if (dx === 0 || Math.abs(dx) === Infinity || Math.abs(dy) === Infinity)
      return undefined;
    const slope: number = dy / dx;
    if (slope === 0 || Math.abs(slope) === Infinity) {
      const endLow: IStation = x0 === low ? s0 : (station(low) ?? s0);
      return resultWith(endLow, limit);
    }
    const guess: number = Math.max(low, Math.min(high, x0 - s0.miss / slope));
    const sGuess: IStation | undefined =
      guess === x0 ? s0 : guess === x1 ? s1 : station(guess);
    if (sGuess === undefined) return undefined;
    let best: IStation = closer(
      closer(x0 === low ? s0 : sGuess, x1 === high ? s1 : sGuess),
      sGuess,
    );
    if (Math.abs(best.miss) <= limit) return resultWith(best, limit);
    const refined: number = Math.max(low, Math.min(high, guess - sGuess.miss / slope));
    if (refined !== guess && refined !== x0 && refined !== x1) {
      const sRefined: IStation | undefined = station(refined);
      if (sRefined !== undefined) best = closer(best, sRefined);
    }
    return resultWith(best, limit);
  }

  /** The measure at one size, or nothing where it has none, read once for each size. */
  function station(at: number): IStation | undefined {
    if (readStations.has(at)) return readStations.get(at);
    const read: IStation | undefined = measureAt(at);
    readStations.set(at, read);
    return read;
  }

  function measureAt(at: number): IStation | undefined {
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
      const miss: number = value - target.value;
      // An overflowing station or residual cannot satisfy any finite target.
      if (Math.abs(value) === Infinity || Math.abs(miss) === Infinity)
        throw new RangeError("Measure overflowed binary64");
      return { at, value, miss };
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      failure ??= error;
      return undefined;
    }
  }

  function taken(at: number): IModelMeasure {
    if (foldedMeasure !== null) {
      return evaluateFolded(foldedMeasure, { value: at, unit: open.unit });
    }
    const { measure } = law;
    const own = (quantity: Quantity): IModelMeasure =>
      !quantity.model && quantity.dimension === open.name
        ? { value: at, unit: open.unit }
        : readCached(quantity);
    return {
      unit: "m",
      value: outlineLength(
        (measure as Exclude<Solve["measure"], Expression>).outline.map(
          (entry, i): IAutoMovieVector2 | IAutoMovieModelSolve.IArc =>
            fixedOutline![i] ?? evaluateOutlineEntry(entry, own),
        ),
        fixedArcs,
      ),
    };
  }

  /** One end of the bracket, stated by the law or by the limit of the size. */
  function end(side: "minimum" | "maximum"): IModelMeasure {
    const stated: Expression | undefined = law[side];
    const own = open.limit?.[side] ?? null;
    if (stated === undefined && own === null)
      throw new RangeError(`State the ${side} of ${open.name}, where the search for it ends`);
    const measured: IModelMeasure = stated !== undefined
      ? modelArithmetic(stated, readCached)
      : typeof own === "string"
        ? readCached({ dimension: own })
        : modelBound(own!, open.unit);
    if (measured.unit !== undefined && measured.unit !== open.unit)
      throw new RangeError(`The ${side} of ${open.name} is in ${measured.unit || "no unit"}, not in ${open.unit || "no unit"}`);
    return measured;
  }

  /** The size between two stations at which the miss changes its sign. */
  function close(a: IStation, b: IStation, limit: number): IStation | undefined {
    const span: number = b.at - a.at;
    if (span === 0) return a;
    let lo: IStation = a;
    let hi: IStation = b;
    let lastEval: IStation | undefined;
    const atT = (t: number): number => (t <= 0 ? a.at : t >= 1 ? b.at : a.at + t * span);
    const recordBracket = (s: IStation): void => {
      if (s.miss === 0) {
        lo = s;
        hi = s;
      } else if (s.miss > 0 === lo.miss > 0) lo = s;
      else hi = s;
    };
    // Search in normalized [0, 1] coordinates so sub-1e-12 brackets (e.g. S = 2^-45)
    // still take interior steps rather than immediately terminating at a global width floor.
    const primary = bracketedRootSearch(
      (t: number): number | null => {
        if (t === 0) return a.miss;
        if (t === 1) return b.miss;
        const x: number = atT(t);
        if (x === a.at) return a.miss;
        if (x === b.at) return b.miss;
        const s: IStation | undefined = station(x);
        if (s !== undefined) {
          lastEval = s;
          recordBracket(s);
        }
        return s?.miss ?? null;
      },
      0,
      1,
      ACCURACY,
      MAX_ROOT_ITERATIONS,
    );
    const primaryT: number = primary.success ? primary.value : primary.value.at;
    const primaryAt: number = atT(primaryT);
    const found: IStation | undefined =
      primaryAt === a.at
        ? a
        : primaryAt === b.at
          ? b
          : lastEval?.at === primaryAt
            ? lastEval
            : station(primaryAt);
    if (
      found === undefined ||
      Math.abs(found.miss) <= limit ||
      lo.miss === 0 ||
      hi.miss === 0 ||
      lo.miss > 0 === hi.miss > 0
    )
      return found;
    // Steep slope: refine the remaining narrow bracket in normalized [0, 1] until
    // the original measurement residual meets `limit` or binary64 resolution stops.
    const startLo: IStation = lo;
    const startHi: IStation = hi;
    const subSpan: number = startHi.at - startLo.at;
    if (subSpan === 0) return found;
    const atSubT = (t: number): number =>
      t <= 0 ? startLo.at : t >= 1 ? startHi.at : startLo.at + t * subSpan;
    const refined = bracketedRootSearch(
      (t: number): number | null => {
        if (t === 0) return startLo.miss;
        if (t === 1) return startHi.miss;
        const x: number = atSubT(t);
        if (x === startLo.at) return startLo.miss;
        if (x === startHi.at) return startHi.miss;
        const s: IStation | undefined = station(x);
        if (s !== undefined) {
          lastEval = s;
          if (Math.abs(s.miss) <= limit) return 0;
        }
        return s?.miss ?? null;
      },
      0,
      1,
      16 * Number.EPSILON,
      MAX_ROOT_ITERATIONS,
    );
    const refinedT: number = refined.success ? refined.value : refined.value.at;
    const refinedAt: number = atSubT(refinedT);
    if (refinedAt === startLo.at) return startLo;
    if (refinedAt === startHi.at) return startHi;
    if (lastEval?.at === refinedAt) return lastEval;
    return station(refinedAt);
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

type OutlineEntry = Exclude<Solve["measure"], Expression>["outline"][number];

function evaluateOutlineEntry(
  entry: OutlineEntry,
  own: (quantity: Quantity) => IModelMeasure,
): IAutoMovieVector2 | IAutoMovieModelSolve.IArc {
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
  return "center" in entry
    ? {
        center: point(entry.center),
        radii: point(entry.radii),
        from: number(entry.from, "degrees"),
        to: number(entry.to, "degrees"),
      }
    : point(entry);
}

function expressionMentions(expr: Expression, name: string): boolean {
  if (typeof expr === "number") return false;
  if ("dimension" in expr) return !expr.model && expr.dimension === name;
  if ("function" in expr) {
    if (expr.function === "ordered")
      return expr.by.some((key) => expressionMentions(key, name)) ||
        expr.values.some((value) => expressionMentions(value, name)) ||
        expressionMentions(expr.index, name);
    return expressionMentions(expr.of, name);
  }
  return expressionMentions(expr.left, name) || expressionMentions(expr.right, name);
}

function outlineEntryMentions(
  entry: OutlineEntry,
  name: string,
): boolean {
  if ("center" in entry) {
    return (
      expressionMentions(entry.center.x, name) ||
      expressionMentions(entry.center.y, name) ||
      expressionMentions(entry.radii.x, name) ||
      expressionMentions(entry.radii.y, name) ||
      expressionMentions(entry.from, name) ||
      expressionMentions(entry.to, name)
    );
  }
  return expressionMentions(entry.x, name) || expressionMentions(entry.y, name);
}

type FoldedExpr =
  | { readonly kind: "const"; readonly measure: IModelMeasure; readonly dependent: false; readonly affine: true }
  | { readonly kind: "open"; readonly dependent: true; readonly affine: true }
  | {
      readonly kind: "ordered";
      readonly by: readonly FoldedExpr[];
      readonly values: readonly FoldedExpr[];
      readonly index: FoldedExpr;
      readonly dependent: true;
      readonly affine: false;
    }
  | {
      readonly kind: "unary";
      readonly fn: IAutoMovieModelDeclaration.IFunction<string>["function"];
      readonly of: FoldedExpr;
      readonly dependent: true;
      readonly affine: false;
    }
  | {
      readonly kind: "binary";
      readonly operator: IAutoMovieModelDeclaration.IArithmetic<string>["operator"];
      readonly left: FoldedExpr;
      readonly right: FoldedExpr;
      readonly dependent: true;
      readonly affine: boolean;
    };

const OPEN_TOKEN: string = "\0open";

function foldExpression(
  expr: Expression,
  openName: string,
  readOther: (quantity: Quantity) => IModelMeasure,
): FoldedExpr {
  if (typeof expr === "number")
    return { kind: "const", measure: { value: expr }, dependent: false, affine: true };
  if ("dimension" in expr) {
    const dim: string = expr.dimension;
    if (!expr.model && dim === openName)
      return { kind: "open", dependent: true, affine: true };
    const measure: IModelMeasure = readOther(
      expr.model ? { model: expr.model, dimension: dim } : { dimension: dim },
    );
    return { kind: "const", measure, dependent: false, affine: true };
  }
  if ("function" in expr) {
    if (expr.function === "ordered") {
      const fold = (term: Expression): FoldedExpr => foldExpression(term, openName, readOther);
      const by: FoldedExpr[] = expr.by.map(fold);
      const values: FoldedExpr[] = expr.values === expr.by ? by : expr.values.map(fold);
      const index: FoldedExpr = fold(expr.index);
      if (!index.dependent && by.every((key) => !key.dependent) && values.every((value) => !value.dependent)) {
        const keys: IModelMeasure[] = by.map((key) => key.measure);
        const measure: IModelMeasure = orderedMeasure(keys, values.map((value) => value.measure), index.measure);
        return { kind: "const", measure, dependent: false, affine: true };
      }
      return { kind: "ordered", by, values, index, dependent: true, affine: false };
    }
    const inner: FoldedExpr = foldExpression(expr.of, openName, readOther);
    if (!inner.dependent) {
      const measure: IModelMeasure = modelArithmetic(
        { function: expr.function, of: { dimension: OPEN_TOKEN } },
        () => inner.measure,
      );
      return { kind: "const", measure, dependent: false, affine: true };
    }
    return { kind: "unary", fn: expr.function, of: inner, dependent: true, affine: false };
  }
  const left: FoldedExpr = foldExpression(expr.left, openName, readOther);
  const right: FoldedExpr = foldExpression(expr.right, openName, readOther);
  if (!left.dependent && !right.dependent) {
    const measure: IModelMeasure = modelArithmetic(
      { operator: expr.operator, left: { dimension: "l" }, right: { dimension: "r" } },
      (q) => (q.dimension === "l" ? left.measure : right.measure),
    );
    return { kind: "const", measure, dependent: false, affine: true };
  }
  const affine: boolean =
    expr.operator === "+" || expr.operator === "-"
      ? left.affine && right.affine
      : expr.operator === "*"
        ? left.affine && right.affine && !(left.dependent && right.dependent)
        : expr.operator === "/"
          ? left.affine && !right.dependent
          : false;
  return { kind: "binary", operator: expr.operator, left, right, dependent: true, affine };
}

function extractAffine(node: FoldedExpr): readonly [slope: number, intercept: number] | null {
  switch (node.kind) {
    case "const":
      return [0, node.measure.value];
    case "open":
      return [1, 0];
    case "ordered":
    case "unary":
      return null;
    case "binary": {
      const left = extractAffine(node.left);
      const right = extractAffine(node.right);
      if (left === null || right === null) return null;
      const [a1, b1] = left;
      const [a2, b2] = right;
      let slope: number;
      let intercept: number;
      switch (node.operator) {
        case "+":
          slope = a1 + a2;
          intercept = b1 + b2;
          break;
        case "-":
          slope = a1 - a2;
          intercept = b1 - b2;
          break;
        case "*":
          if (a1 !== 0 && a2 !== 0) return null;
          slope = a1 * b2 + a2 * b1;
          // Underflow of a nonzero slope to 0 must not masquerade as a constant expression.
          if (((a1 !== 0 && b2 !== 0) || (a2 !== 0 && b1 !== 0)) && slope === 0)
            return null;
          intercept = b1 * b2;
          break;
        case "/":
          if (a2 !== 0 || b2 === 0) return null;
          slope = a1 / b2;
          if (a1 !== 0 && slope === 0) return null;
          intercept = b1 / b2;
          break;
        case ">":
        case "^":
        case "max":
        case "min":
          return null;
      }
      // Intermediate affine folding can overflow binary64.
      if (Math.abs(slope) === Infinity || Math.abs(intercept) === Infinity)
        return null;
      return [slope, intercept];
    }
  }
}

function evaluateFolded(node: FoldedExpr, openMeasure: IModelMeasure): IModelMeasure {
  switch (node.kind) {
    case "const":
      return node.measure;
    case "open":
      return openMeasure;
    case "ordered": {
      const read = (term: FoldedExpr): IModelMeasure => evaluateFolded(term, openMeasure);
      const keys: IModelMeasure[] = node.by.map(read);
      return orderedMeasure(keys, node.by === node.values ? keys : node.values.map(read), read(node.index));
    }
    case "unary": {
      const inner: IModelMeasure = evaluateFolded(node.of, openMeasure);
      return modelArithmetic(
        { function: node.fn, of: { dimension: OPEN_TOKEN } },
        () => inner,
      );
    }
    case "binary": {
      const left: IModelMeasure = evaluateFolded(node.left, openMeasure);
      const right: IModelMeasure = evaluateFolded(node.right, openMeasure);
      return modelArithmetic(
        { operator: node.operator, left: { dimension: "l" }, right: { dimension: "r" } },
        (q) => (q.dimension === "l" ? left : right),
      );
    }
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

/** Deterministic iteration cap for Brent root closing. */
const MAX_ROOT_ITERATIONS: number = 64;

/** Deterministic iteration cap for Brent minimum search. */
const MAX_MINIMUM_ITERATIONS: number = 100;

/** Argument tolerance for minimum search derived from `ACCURACY`. */
function minimumWidth(a: number, b: number): number {
  return Math.max(
    ACCURACY * Math.max(1, Math.abs(a), Math.abs(b)),
    Number.MIN_VALUE,
  );
}
