import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieErrorFeasible,
  IAutoMovieModelBand,
  IAutoMovieModelChoice,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelFigures,
  IAutoMovieModelLaw,
  IAutoMovieModelLimit,
  IAutoMovieModelReader,
  IAutoMovieModelValue,
  IAutoMovieResult,
} from "@automovie/interface";

import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import { familyFinding } from "../family/familyFinding";
import type { IModelDraw } from "./IModelDraw";
import type { IModelMeasure } from "./IModelMeasure";
import type { IModelRange } from "./IModelRange";
import type { IModelRow } from "./IModelRow";
import type { IRounded } from "./IRounded";
import { chooseModelOptions } from "./chooseModelOptions";
import { constrainDraw } from "./constrainDraw";
import { leavesModelRange } from "./leavesModelRange";
import { limitMinimum } from "./limitMinimum";
import { modelArithmetic } from "./modelArithmetic";
import { modelLaw } from "./modelLaw";
import { modelMeasure } from "./modelMeasure";
import { modelSolve } from "./modelSolve";
import { narrowModelRange } from "./narrowModelRange";
import { prepareModelBands } from "./prepareModelBands";
import { prepareModelRows } from "./prepareModelRows";
import { roundedLaw } from "./roundedLaw";
import { roundedSum } from "./roundedSum";
import { selectModelClauses } from "./selectModelClauses";
import { sourceText } from "./sourceText";
import { wrongSide } from "./wrongSide";

/**
 * Resolve the sizes of a model, with the options of each axis chosen before any size that
 * depends on them. A size that nothing supplies is left out.
 *
 * What the author states is the size. A law and a figure hold where nothing is stated, and
 * a band says what a seed draws from, so a warning names a band or figure that a stated
 * size leaves. A preset's single value only fills in what is not stated. An error names a size that the object cannot have: past its limit, broken
 * where a count is due, on the wrong side of zero for its band, or against a row.
 *
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode): sizes that depend on others
 */
export function drawModel(
  input: Draw, measured?: IAutoMovieCompilerModelProvider.ICarrier["measured"],
  figureSource: "axis" | "option" = "option",
): IAutoMovieResult<
  IModelDraw, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, IModelDraw | null
> {
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const warnings: typeof errors = [];
  const constants: Map<object, IModelMeasure> = new Map();
  const rangeOf = prepareModelBands(constants);
  const selection = input.clauses?.length ? selectModelClauses(input, errors, constants) : undefined;
  const draw: Draw = selection?.draw ?? input;
  const options: Map<string, string> = new Map();
  const values: Map<string, number> = new Map();
  const figures: Map<string, string> = new Map();
  const bands: Map<string, IAutoMovieModelBand> = new Map();
  const raw: Map<string, Spec | undefined> = new Map(Object.entries(draw.bands ?? {}));
  const laws = new Map(Object.entries(draw.laws ?? {}).sort(compare));
  const narrows: Map<string, InputBand[]> = new Map();
  let choiceKeys: Set<string> | undefined;
  const visiting: Set<string> = new Set();
  /** Sizes without a value whose cause is told. What reads one tells nothing more. */
  const blocked: Set<string> = new Set();
  let blockedRead: Error | undefined;
  function unavailableDimension(): never {
    blockedRead ??= new Error("A required dimension was left out.");
    throw blockedRead;
  }
  /** Bands that no row leaves a value in. Those rows are told by the band. */
  const strained: Set<string> = new Set();
  const dependencies: Map<string, Set<string>> = new Map();
  const roundings: Map<string, number> = new Map();
  const measureErrors: Map<string, number> = new Map();
  const limits: Map<string, ResolvedLimit> = new Map();
  if (draw.seed !== undefined && !Number.isSafeInteger(draw.seed))
    tell(["seed"], "The seed must be a safe integer.");
  for (const { path, values: labels } of draw.distinctLabels ?? []) {
    const first: Map<number, number> = new Map();
    for (const [index, label] of labels.entries()) {
      if (!Number.isSafeInteger(label) || label < 0) {
        errors.push({
          ...familyFinding("model.draw", "range", [...path, index], label,
            "A label must be a nonnegative safe integer.", "Supply a nonnegative whole label in range."),
          feasible: { kind: "range", minimum: 0, maximum: Number.MAX_SAFE_INTEGER, unit: "", whole: true },
        });
        continue;
      }
      const previous: number | undefined = first.get(label);
      if (previous === undefined) first.set(label, index);
      else errors.push(familyFinding("model.draw", "duplicate", [...path, index], label,
        `This label already occurs at index ${previous}.`, "Supply a distinct nonnegative integer label."));
    }
  }
  const authored = new Map(Object.entries(draw.fixed ?? {}));
  const bounds = new Map(Object.entries(draw.limits ?? {}));
  const activeInputs: Set<string> = new Set();
  /** Sizes of an axis without a fitting option, which its own finding explains. */
  const unavailable: Set<string> = new Set();
  for (const [key, source] of Object.entries(draw.wearer ?? {}).sort(compare)) {
    const measure = source !== undefined && measured && Object.hasOwn(measured, source)
      ? measured[source]
      : undefined;
    if (!measure)
      tell(["wearer", key], `What carries the model has no measure ${source}.`,
        "Mount it on what has this measure, or state the dimension.");
    else if (draw.units[key] !== measure.unit)
      tell(["wearer", key], `The carrier gives ${source} in ${measure.unit || "no unit"}, not in ${draw.units[key] || "no unit"}.`);
    else if (authored.get(key) !== undefined)
      tell(["wearer", key], "Wearer and fixed dimensions cannot share a provider.");
    else {
      authored.set(key, measure.value);
      activeInputs.add(key);
      continue;
    }
    if (authored.get(key) === undefined) blocked.add(key);
  }
  const choiceInput = measured
    ? { ...draw, fixed: Object.fromEntries(authored) }
    : draw;
  for (
    const [axis, { name, option, figures: published }] of
    chooseModelOptions(choiceInput, random, errors, unavailable, constants, rangeOf)
  ) {
    options.set(axis, name);
    for (const [key, value] of Object.entries(option.fixed ?? {}).sort(
      compare,
    )) {
      if (value === undefined) continue;
      if (
        Object.hasOwn(draw.wearer ?? {}, key) ||
        (authored.get(key) !== undefined &&
        authored.get(key) !== value)
      )
        tell(["choices", axis, "options", name, "fixed", key], "Conflicting authored measurements.");
      if (authored.get(key) === undefined) authored.set(key, value);
      activeInputs.add(key);
    }
    for (
      const [key, limit] of
      Object.entries(option.limits ?? {}).sort(compare)
    ) {
      if (!limit) continue;
      if (bounds.has(key))
        tell(["choices", axis, "options", name, "limits", key], "Multiple measurement limits.");
      else bounds.set(key, limit);
    }
    for (const [key, value] of published ?? []) {
      if (values.has(key)) {
        tell(["choices", axis], `Conflicting figure ${key}`);
        continue;
      }
      values.set(key, value);
      figures.set(key, figureSource === "axis" ? axis : name);
    }
    for (const [key, band] of Object.entries(option.bands ?? {}))
      if (band) raw.set(key, band);
    for (const [key, law] of Object.entries(option.laws ?? {}).sort(compare))
      if (law) laws.set(key, law);
    for (
      const [key, band] of
      Object.entries(option.narrows ?? {}).sort(compare)
    ) {
      if (!band) continue;
      let list: InputBand[] | undefined = narrows.get(key);
      if (!list) narrows.set(key, list = []);
      list.push(band);
    }
  }
  for (const [name, unit] of Object.entries(draw.units).sort(compare)) {
    const spec: Spec | undefined = raw.get(name);
    const rule: IAutoMovieModelLimit | undefined = bounds.get(name);
    const fixed: number | undefined = authored.get(name);
    if (
      Object.hasOwn(draw.wearer ?? {}, name) &&
      (spec ||
      laws.has(name) ||
      values.has(name) ||
      narrows.has(name))
    ) {
      tell(["wearer", name], "Wearer dimensions cannot have another provider.");
      if (fixed !== undefined) {
        values.set(name, fixed);
        figures.delete(name);
        continue;
      }
    }
    const figure: number | undefined = values.get(name);
    const range: IModelRange | undefined = spec && figure === undefined
      ? narrowed(name, unit, spec)
      : undefined;
    const band: IAutoMovieModelBand | undefined = range?.band;
    if (band) bands.set(name, band);
    if (fixed === undefined) {
      if (figure !== undefined || band) continue;
      if (spec) blocked.add(name);
      else if (laws.has(name)) continue;
      else if (rule?.required) {
        tell(
          ["fixed", name],
          `Supply the required measurement from ${sourceText(rule.source)}`,
        );
        blocked.add(name);
      } else if (unavailable.has(name)) blocked.add(name);
      continue;
    }
    if (
      figure === undefined && !spec && !rule && !laws.has(name) &&
      !activeInputs.has(name) && (selection?.inactive.has(name) || isInactiveChoiceKey(name))
    ) {
      if (selection?.inactive.has(name))
        tell(["fixed", name], "Only an inactive clause has this measurement.",
          "Omit the measurement or enable its clause.", fixed);
      else tell(["fixed", name], "Only an option that is not chosen has this measurement.");
      blocked.add(name);
      continue;
    }
    const counter = rule?.whole
      ? rule.source
      : band?.whole
        ? band.source
        : undefined;
    const counted: string | undefined = counter && sourceText(counter);
    const broken: boolean = counted !== undefined &&
      !Number.isSafeInteger(fixed);
    if (broken)
      tell(["fixed", name], `Not a whole number, which ${counted} asks for`, undefined, fixed);
    let limit: ResolvedLimit | undefined;
    if (rule) {
      try {
        limit = { ...rule, ...limitMinimum(rule, constants) };
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        tell(["limits", name, "minimum"], error.message);
      }
    }
    let missedWholeLimit: boolean = false;
    if (
      !broken &&
      limit?.whole &&
      typeof limit.minimum !== "string" &&
      typeof limit.maximum !== "string" &&
      limit.unit === draw.units[name] &&
      sourceText(limit.source)
    ) {
      const openMin: boolean = limit.open === "minimum" || limit.open === "both";
      const openMax: boolean = limit.open === "maximum" || limit.open === "both";
      // What rounding alone holds off an excluded bound lies on it.
      const missesMin: boolean = limit.minimum !== null && (openMin
        ? fixed <= limit.minimum + limit.minimumError
        : fixed < limit.minimum - limit.minimumError);
      const missesMax: boolean =
        limit.maximum !== null && (openMax ? fixed >= limit.maximum : fixed > limit.maximum);
      if (missesMin || missesMax) {
        tell(
          ["fixed", name],
          `Value outside ${sourceText(limit.source)}`,
          "Choose a value in the resolved interval.",
          fixed,
          {
            kind: "range",
            minimum: limit.minimum,
            maximum: limit.maximum,
            unit: limit.unit,
            ...(limit.open ? { open: limit.open } : {}),
          },
        );
        missedWholeLimit = true;
      }
    }
    // An invalid whole count is never rounded to an unauthored number; downstream readers see 0.
    values.set(name, broken || missedWholeLimit ? 0 : fixed);
    if (limit && !broken && !missedWholeLimit) limits.set(name, limit);
    if (figure !== undefined && figure !== fixed) {
      const source: string = figures.get(name)!;
      const model: string = figureSource === "axis" ? options.get(source)! : source;
      figures.delete(name);
      warn(
        name,
        fixed,
        `Value differs from the one of ${model}`,
        figure,
        figure,
        unit,
      );
    }
    if (!broken && range && band && leavesModelRange(fixed, range)) {
      const reason: string = `Value outside ${sourceText(band.source)}`;
      if (wrongSide(fixed, band.minimum)) {
        tell(["fixed", name], reason, undefined, fixed,
          { kind: "range", minimum: band.minimum, maximum: band.maximum, unit });
        if (band.whole) values.set(name, 0);
      } else if (!spec || !("value" in
        spec))
        warn(name, fixed, reason, band.minimum, band.maximum, unit);
    }
  }
  const constraints: readonly (IModelRow | null)[] = prepareModelRows(draw, tell);
  type IndexedConstraint = {
    readonly row: IModelRow;
    readonly pos: number;
    readonly coefficient: number;
    readonly state?: {
      prefixIndex: number;
      prefixLow: number;
      prefixHigh: number;
      prefixLowAbs: number;
      prefixHighAbs: number;
      prefixLowErr: number;
      prefixHighErr: number;
      readonly suffixLow: readonly number[];
      readonly suffixHigh: readonly number[];
      readonly suffixLowAbs: readonly number[];
      readonly suffixHighAbs: readonly number[];
      readonly suffixLowErr: readonly number[];
      readonly suffixHighErr: readonly number[];
    };
  };
  const rowsByName: Map<string, IndexedConstraint[]> = new Map();
  const HALF_EPS: number = Number.EPSILON / 2;
  rows: for (const row of constraints) {
    if (row === null || !bands.size) continue;
    const entries = row.entries ?? [];
    let state: IndexedConstraint["state"] | undefined;
    if (entries.length >= 4) {
      const len: number = entries.length;
      const suffixLow: number[] = new Array<number>(len + 1);
      const suffixHigh: number[] = new Array<number>(len + 1);
      const suffixLowAbs: number[] = new Array<number>(len + 1);
      const suffixHighAbs: number[] = new Array<number>(len + 1);
      const suffixLowErr: number[] = new Array<number>(len + 1);
      const suffixHighErr: number[] = new Array<number>(len + 1);
      suffixLow[len] = 0;
      suffixHigh[len] = 0;
      suffixLowAbs[len] = 0;
      suffixHighAbs[len] = 0;
      suffixLowErr[len] = 0;
      suffixHighErr[len] = 0;
      for (let i: number = len - 1; i >= 0; --i) {
        const [other, factor] = entries[i]!;
        const fixed: number | undefined = values.get(other);
        const band = fixed === undefined ? bands.get(other) : undefined;
        if (fixed === undefined && !band) continue rows;
        const loVal: number = fixed ?? band!.minimum;
        const hiVal: number = fixed ?? band!.maximum;
        const a: number = factor * loVal;
        const b: number = factor * hiVal;
        const minVal: number = a < b ? loVal : hiVal;
        const maxVal: number = a > b ? loVal : hiVal;
        const minProd: number = a < b ? a : b;
        const maxProd: number = a > b ? a : b;
        const ce: number = row.coeffErrors?.[other] ?? 0;
        const absFactor: number = Math.abs(factor);
        suffixLow[i] = minProd + suffixLow[i + 1]!;
        suffixHigh[i] = maxProd + suffixHigh[i + 1]!;
        suffixLowAbs[i] = Math.abs(minProd) + suffixLowAbs[i + 1]!;
        suffixHighAbs[i] = Math.abs(maxProd) + suffixHighAbs[i + 1]!;
        suffixLowErr[i] = (absFactor * HALF_EPS + ce) * Math.abs(minVal) + suffixLowErr[i + 1]!;
        suffixHighErr[i] = (absFactor * HALF_EPS + ce) * Math.abs(maxVal) + suffixHighErr[i + 1]!;
      }
      state = {
        prefixIndex: 0,
        prefixLow: 0,
        prefixHigh: 0,
        prefixLowAbs: 0,
        prefixHighAbs: 0,
        prefixLowErr: 0,
        prefixHighErr: 0,
        suffixLow,
        suffixHigh,
        suffixLowAbs,
        suffixHighAbs,
        suffixLowErr,
        suffixHighErr,
      };
    } else {
      for (const [name] of entries)
        if (!values.has(name) && !bands.has(name)) continue rows;
    }
    for (let i: number = 0; i < entries.length; ++i) {
      const [key, coefficient] = entries[i]!;
      if (values.has(key)) continue;
      let bucket: IndexedConstraint[] | undefined = rowsByName.get(key);
      if (!bucket) {
        bucket = [];
        rowsByName.set(key, bucket);
      }
      bucket.push({ row, pos: i, coefficient, state });
    }
  }
  for (const [name, band] of bands) {
    if (values.has(name)) continue;
    let low: number = band.minimum;
    let high: number = band.maximum;
    const relevant: readonly IndexedConstraint[] | undefined = rowsByName.get(name);
    if (relevant) {
      try {
        [low, high] = constrainDraw(name, band, EMPTY_ROWS, values, bands, relevant);
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        tell(["bands", name], error.message);
        strained.add(name);
      }
    }
    const chosen: number =
      low === high
        ? low
        : draw.seed === undefined
          ? middle(low, high, !!band.whole)
          : sample(low, high, !!band.whole, random("dimension", name));
    if (low !== high && draw.seed === undefined && draw.unseeded !== "midpoint")
      tell(
        ["bands", name],
        `Supply a seed or a fixed ${name}; drawn at midpoint ${chosen}`,
        undefined,
        chosen,
        undefined,
        "missing",
      );
    values.set(name, chosen);
  }
  for (const [name, law] of laws) {
    if (!law || values.has(name) || bands.has(name)) continue;
    try {
      measure(name);
    } catch (error) {
      if (!blockedRead || error !== blockedRead) {
        if (!(error instanceof RangeError)) throw error;
        tell(["laws", name], error.message);
      }
      const fixed: number | undefined = authored.get(name);
      if (fixed === undefined) blocked.add(name);
      else values.set(name, fixed);
    }
  }
  const reachableCache: Map<string, ReadonlySet<string>> = new Map();
  const reachableFrom = (key: string): ReadonlySet<string> => {
    const cached: ReadonlySet<string> | undefined = reachableCache.get(key);
    if (cached !== undefined) return cached;
    const seen: Set<string> = new Set([key]);
    for (const current of seen)
      for (const child of dependencies.get(current) ?? []) seen.add(child);
    reachableCache.set(key, seen);
    return seen;
  };
  for (const [name, limit] of limits) {
    const fixed: number = values.get(name)!;
    const bound = (key: string | number | null): number | null => {
      if (typeof key !== "string") return key;
      const seen: ReadonlySet<string> = reachableFrom(key);
      if (blocked.has(key) && !values.has(key)) unavailableDimension();
      if (seen.has(name) || draw.units[key] !== limit.unit || !values.has(key))
        throw new RangeError(`Invalid dependent bound ${key}`);
      return values.get(key)!;
    };
    // A bound that is a law's result is rounded, and so is what is stated against it.
    // A constant bound has no more than the error of its own arithmetic.
    const rounded = (key: string | number | null, own: number = 0): number =>
      typeof key === "string" ? rounding(key) + rounding(name) : own;
    const minimumRounded = (): number => rounded(limit.minimum, limit.minimumError);
    try {
      const minimum: number | null = bound(limit.minimum);
      const maximum: number | null = bound(limit.maximum);
      if (limit.unit !== draw.units[name] || !sourceText(limit.source) || (minimum !== null && maximum !== null &&
        minimum >= maximum && (limit.open || (minimum > maximum &&
          minimum > maximum + minimumRounded() + rounded(limit.maximum)))))
        throw new RangeError("Inconsistent measurement limit.");
      const openMin: boolean = limit.open === "minimum" || limit.open === "both";
      const openMax: boolean = limit.open === "maximum" || limit.open === "both";
      // What rounding alone holds off an excluded bound lies on it.
      const missesMin: boolean = minimum !== null && (
        openMin
          ? fixed <= minimum || fixed <= minimum + minimumRounded()
          : fixed < minimum && fixed < minimum - minimumRounded()
      );
      const missesMax: boolean = maximum !== null && (
        openMax
          ? fixed >= maximum || fixed >= maximum - rounded(limit.maximum)
          : fixed > maximum && fixed > maximum + rounded(limit.maximum)
      );
      if (missesMin || missesMax) {
        tell(["fixed", name], `Value outside ${sourceText(limit.source)}`, "Choose a value in the resolved interval.", fixed, {
          kind: "range", minimum, maximum, unit: limit.unit, ...(limit.open ? { open: limit.open } : {}) });
        // A whole count that misses its limit never builds an unauthored count; downstream readers see 0.
        if (limit.whole) {
          values.set(name, 0);
          for (const [lawName, law] of laws) {
            if (!law || authored.has(lawName) || bands.has(lawName)) continue;
            if (reachableFrom(lawName).has(name)) {
              values.delete(lawName);
              try {
                measure(lawName);
              } catch {
                // Keep prior fallback if re-evaluation fails.
              }
            }
          }
        }
      }
    } catch (error) {
      if (blockedRead && error === blockedRead) continue;
      if (!(error instanceof RangeError)) throw error;
      tell(["limits", name], error.message);
    }
  }
  for (const [index, row] of constraints.entries()) {
    if (row === null) continue;
    const terms: readonly (readonly [string, number])[] = row.entries ?? [];
    // A row about a size that is left out says nothing about the others.
    if (
      terms.some(([name]) => strained.has(name) || !values.has(name))
    )
      continue;
    let total: number = 0;
    for (const [name, factor] of terms)
      total += factor * values.get(name)!;
    const least: number = row.minimum ?? -Infinity;
    const most: number = row.maximum ?? Infinity;
    // Weighted sum of dimensions can overflow to Infinity.
    if (Math.abs(total) !== Infinity) {
      if (!row.open && total >= least && total <= most) continue;
      let coeffErrTotal: number = 0;
      if (row.coeffErrors) {
        for (const [name] of terms) {
          const ce: number | undefined = row.coeffErrors[name];
          if (ce) coeffErrTotal += ce * Math.abs(values.get(name)!);
        }
      }
      const error: number =
        roundedSum(
          terms.map(([name, factor]) => ({
            factor,
            term: { value: values.get(name)!, error: rounding(name) },
          })),
        ) + coeffErrTotal;
      // What rounding alone holds off an excluded bound lies on it.
      const lowerError = error + (row.minimumError ?? 0);
      const upperError = error + (row.maximumError ?? 0);
      const above: boolean = row.open === "minimum" || row.open === "both"
        ? total > least + lowerError
        : total >= least - lowerError;
      const below: boolean = row.open === "maximum" || row.open === "both"
        ? total < most - upperError
        : total <= most + upperError;
      if (above && below) continue;
    }
    tell(
      ["constraints", index],
      sourceText(row.reason),
      `Correct ${terms.map(([name]) => name).join(", ")} in ${draw.family}.`,
    );
  }
  const value: IModelDraw = {
    dimensions: Object.fromEntries(values),
    provenance: {
      bands: Object.fromEntries(bands),
      models: Object.fromEntries(options),
      figures: Object.fromEntries(figures),
      units: draw.units,
    },
  };
  const beside = warnings.length ? { warnings } : {};
  return errors.length
    ? { success: false, value, errors, ...beside }
    : { success: true, value, ...beside };

  /** The band of a size with each narrowing that can be read, or none without a usable range. */
  function narrowed(
    name: string, unit: AutoMovieModelUnit, spec: Spec,
  ): IModelRange | undefined {
    let range: IModelRange | undefined;
    try {
      const resolved: IModelRange = rangeOf(spec);
      const own: IAutoMovieModelBand = resolved.band;
      if (
        !("rows" in spec) &&
        own.minimum <= own.maximum &&
        own.unit === unit
      ) {
        const minimum: number = own.minimum;
        const maximum: number = own.maximum;
        range = {
          ...resolved,
          band: {
            unit,
            source: own.source,
            minimum,
            maximum,
            ...(own.whole && { whole: true }),
          },
        };
      }
      if (
        own.unit !== unit ||
        !sourceText(own.source) ||
        own.minimum > own.maximum ||
        !counts(own)
      )
        throw new RangeError("Invalid range, count or unit");
      range ??= resolved;
      for (const narrow of narrows.get(name) ?? []) {
        const checked: IModelRange = rangeOf(narrow);
        if (checked.band.unit !== unit)
          throw new RangeError("Narrowing uses the wrong unit");
        const next: IModelRange = narrowModelRange(range, checked);
        if (next.band.minimum > next.band.maximum || !counts(next.band))
          throw new RangeError("Invalid range, count or unit");
        range = next;
      }
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      tell(["bands", name], error.message);
    }
    return range;
  }

  function measure(name: string): IModelMeasure {
    const unit: AutoMovieModelUnit | undefined = draw.units[name];
    if (unit === undefined || !Object.hasOwn(draw.units, name))
      throw new RangeError(`Unknown dimension ${name}`);
    const value: number | undefined = values.get(name);
    if (value !== undefined) {
      const err: number | undefined = measureErrors.get(name);
      return err !== undefined ? { value, unit, error: err } : { value, unit };
    }
    if (blocked.has(name)) unavailableDimension();
    const law: Law | undefined = laws.get(name);
    if (!law) throw new RangeError(`Unavailable input ${name}`);
    if (visiting.has(name)) throw new RangeError(`Cyclic dimension ${name}`);
    visiting.add(name);
    try {
      const inputs: Set<string> = new Set();
      dependencies.set(name, inputs);
      const result: IModelMeasure = evaluate(
        name,
        law,
        (field: string): IModelMeasure => {
          inputs.add(field);
          return measure(field);
        },
      );
      // Law or arithmetic evaluation can overflow to Infinity.
      if (Math.abs(result.value) === Infinity)
        throw new RangeError(`Nonfinite dimension ${name}`);
      if (result.unit !== undefined && result.unit !== unit)
        throw new RangeError(`Expected ${unit} for ${name}`);
      values.set(name, result.value);
      if (result.error !== undefined && result.error > 0 && result.error < Infinity)
        measureErrors.set(name, result.error);
      if (result.missed !== undefined)
        tell(["laws", name], result.missed,
          "Change the value asked for or a size that the measure reads.", result.value);
      if ("source" in law) {
        figures.set(name, law.source);
        extrapolated(name, law);
      }
      return result.error !== undefined && result.error > 0 && result.error < Infinity
        ? { value: result.value, unit, error: result.error }
        : { value: result.value, unit };
    } finally {
      visiting.delete(name);
    }
  }

  function evaluate(
    name: string,
    law: Law,
    resolve: (field: string) => IModelMeasure,
  ): IModelMeasure {
    const read = (q: Quantity): IModelMeasure => {
      if (q.model)
        throw new RangeError("Draw arithmetic only reads local dimensions");
      return resolve(q.dimension);
    };
    return "source" in law
      ? modelLaw(law, resolve)
      : !("type" in law)
        ? modelArithmetic(law, read, undefined, undefined, draw.units[name])
        : law.type !== "solve"
          ? modelMeasure(law, resolve)
          : modelSolve(
              law,
              { name, unit: draw.units[name]!, limit: bounds.get(name) },
              read,
            );
  }

  /** How far rounding alone may have moved a size. Only a size that seems to miss is asked. */
  function rounding(name: string): number {
    const known: number | undefined = roundings.get(name);
    if (known !== undefined) return known;
    const value: number = values.get(name)!;
    const inputs: ReadonlySet<string> | undefined = dependencies.get(name);
    const law: Law | undefined = laws.get(name);
    let error: number;
    // A stated number is a decimal, which its binary form meets to half a unit.
    if (!inputs || !law || authored.get(name) === value)
      error = Number.EPSILON / 2 * Math.abs(value);
    else error = roundedLaw(value, new Map([...inputs].map((
      input,
    ): [string, IRounded] =>
      [input, { value: values.get(input)!, error: rounding(input) }])), (
        input,
        moved,
      ) =>
      evaluate(name, law, (field) => field === input ? { value: moved, unit: draw.units[field]! } : measure(field)).value);
    roundings.set(name, error);
    return error;
  }

  function random(kind: string, name: string): number {
    return createRandom(deriveSeed(String(draw.seed), draw.family, kind, name)).float(
      0,
    );
  }

  function isInactiveChoiceKey(name: string): boolean {
    if (choiceKeys === undefined) {
      choiceKeys = new Set();
      collectChoiceKeys(draw.choices ?? {}, choiceKeys);
    }
    return choiceKeys.has(name);
  }

  function collectChoiceKeys(
    choices: Readonly<Record<string, Choice>>,
    out: Set<string>,
  ): void {
    for (const choice of Object.values(choices)) {
      for (const option of Object.values(choice.options)) {
        for (const group of [option.bands, option.figures, option.laws, option.limits, option.fixed]) {
          if (!group) continue;
          for (const [k, v] of Object.entries(group))
            if (v !== undefined) out.add(k);
        }
        if (option.choices) collectChoiceKeys(option.choices, out);
      }
    }
  }

  function tell(
    path: (string | number)[], reason: string,
    fix: string = `Correct the named measurement or option in ${draw.family}.`,
    value: number | null = null, feasible?: IAutoMovieErrorFeasible,
    kind: "range" | "missing" = "range",
  ): void {
    if (typeof path[1] === "string" && unavailable.has(path[1]) &&
      ["fixed", "bands", "laws", "limits", "wearer"].includes(String(path[0]))) return;
    errors.push({
      ...familyFinding("model.draw", kind, selection?.source(path) ?? path, value, reason, fix),
      ...(feasible && { feasible }),
    });
  }

  /** Tell that a stated size leaves what was published, which is taken as stated. */
  function warn(
    name: string, value: number, reason: string, minimum: number, maximum: number, unit: AutoMovieModelUnit,
  ): void {
    if (unavailable.has(name)) return;
    const path: readonly (string | number)[] = ["fixed", name];
    warnings.push({
      ...familyFinding("model.draw", "range", selection?.source(path) ?? path, value, reason,
        "State a published size, unless the object differs from it on purpose."),
      severity: "warning",
      feasible: { kind: "range", minimum, maximum, unit },
    });
  }

  /** Tell the inputs of a measured relation that lie beyond what its publication measured. */
  function extrapolated(name: string, law: Relation): void {
    for (
      const { dimension, minimum = -Infinity, maximum = Infinity, unit } of
      law.inputs
    ) {
      const value: number = values.get(dimension)!;
      if (value >= minimum && value <= maximum) continue;
      warnings.push({
        ...familyFinding("model.draw", "range", ["laws", name], value,
          `${dimension} lies beyond what ${law.source} measured`,
          `Fix ${name} where the relation does not hold for this object.`),
        severity: "warning",
        feasible: {
          kind: "range", unit,
          minimum: minimum === -Infinity ? null : minimum,
          maximum: maximum === Infinity ? null : maximum,
        },
      });
    }
  }

  // Record order is immaterial to compiler content identity.
  function compare(
    a: readonly [string, unknown],
    b: readonly [string, unknown],
  ): number {
    return a[0] < b[0] ? -1 : a[0] === b[0] ? 0 : 1;
  }
}
type Draw = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDraw>;
type Choice = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelChoice>;
type InputBand = IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>;
type Spec = InputBand | IAutoMovieModelValue | IAutoMovieModelFigures;
type ResolvedLimit = Omit<IAutoMovieModelLimit, "minimum"> & ReturnType<typeof limitMinimum>;
type Relation = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelLaw>;
type Law =
  | Relation
  | IAutoMovieCompilerQueryContext.IData<
      | IAutoMovieModelDeclaration.IArithmetic<string>
      | IAutoMovieModelDeclaration.IFunction<string>
      | IAutoMovieModelDeclaration.IOrdered<string>
      | IAutoMovieModelDeclaration.IMeasure
    >;

type Quantity = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IQuantity>;

const EMPTY_ROWS: readonly IModelRow[] = [];

/** Whether a band for whole numbers ends at whole numbers. */
function counts({ whole, minimum, maximum }: IAutoMovieModelBand): boolean {
  return !whole ||
    (Number.isSafeInteger(minimum) &&
    Number.isSafeInteger(maximum));
}

function middle(low: number, high: number, whole: boolean): number {
  // Opposite signs keep the sum exact for safe integers. For like
  // signs the difference is safe even at the last adjacent integers.
  if (whole)
    return low < 0 && high > 0 ? Math.ceil((low + high) / 2) || 0 : low + Math.ceil((high - low) / 2);
  const sum: number = low + high;
  // Sum of large like-sign bounds can overflow to Infinity.
  return Math.abs(sum) === Infinity ? low / 2 + high / 2 : sum / 2;
}

/** A value between two bounds by a share of them. Rounding does not carry it past one. */
function sample(
  low: number,
  high: number,
  whole: boolean,
  share: number,
): number {
  let value: number;
  if (whole) value = low + Math.floor(share * (high - low + 1));
  else {
    const span: number = high - low;
    // Wide opposite-sign finite bounds can overflow high - low to Infinity.
    value = span === Infinity
      ? (1 - share) * low + share * high
      : low + share * span;
  }
  return Math.max(low, Math.min(high, value));
}
