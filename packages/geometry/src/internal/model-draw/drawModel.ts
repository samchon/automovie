import type {
  AutoMovieModelUnit, IAutoMovieBodyMeasure, IAutoMovieCompilerQueryContext, IAutoMovieCompilerRegistry,
  IAutoMovieModelBand, IAutoMovieModelChoice, IAutoMovieModelConstraint, IAutoMovieModelDeclaration,
  IAutoMovieModelDraw, IAutoMovieModelFigures, IAutoMovieModelLaw, IAutoMovieModelLimit, IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import { familyFinding } from "../family/familyFinding";
import { finiteInputs } from "../family/finiteInputs";
import type { IModelDraw } from "./IModelDraw";
import type { IModelMeasure } from "./IModelMeasure";
import { chooseModelOptions } from "./chooseModelOptions";
import { constrainDraw } from "./constrainDraw";
import { modelArithmetic } from "./modelArithmetic";
import { modelBand } from "./modelBand";
import { modelLaw } from "./modelLaw";
import { modelMeasure } from "./modelMeasure";

type Draw = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDraw>;
type Choice = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelChoice>;
type Law =
  | IAutoMovieModelLaw
  | IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IArithmetic<string>>
  | IAutoMovieModelDeclaration.IMeasure;
type Quantity = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IQuantity>;

// GarmentCode d44962997902 pygarment/garmentcode/params.py:11-54.
// Select active branches before resolving any dependent measurement.
export function drawModel(
  draw: Draw, measured?: Readonly<Partial<IAutoMovieBodyMeasure>>,
): IAutoMovieResult<
  IModelDraw, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null
> {
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] =
    finiteInputs("model.draw", draw);
  if (errors.length) return { success: false, value: null, errors };
  const options: Map<string, string> = new Map();
  const values: Map<string, number> = new Map();
  const figures: Map<string, string> = new Map();
  const bands: Map<string, IAutoMovieModelBand> = new Map();
  const raw = new Map(Object.entries(draw.bands ?? {}).sort(compare));
  const laws = new Map(Object.entries(draw.laws ?? {}).sort(compare));
  const narrows: Map<string, IAutoMovieModelBand[]> = new Map();
  const visiting: Set<string> = new Set();
  const blocked: Set<string> = new Set();
  const dependencies: Map<string, Set<string>> = new Map();
  const limits: Map<string, IAutoMovieModelLimit> = new Map();
  if (draw.seed !== undefined && !Number.isSafeInteger(draw.seed))
    refuse(["seed"], "The seed must be a safe integer.");
  const authored = new Map(Object.entries(draw.fixed ?? {}));
  const bounds = new Map(Object.entries(draw.limits ?? {}));
  const activeInputs: Set<string> = new Set();
  for (const [key, source] of Object.entries(draw.wearer ?? {}).sort(compare)) {
    const value = source && measured?.[source];
    if (!source || !value || value <= 0)
      refuse(["wearer", key], "Missing positive wearer measurement.");
    else if (draw.units[key] !== (source === "mass" ? "kg" : "m"))
      refuse(["wearer", key], "Wrong unit for wearer measurement.");
    else if (authored.get(key) !== undefined)
      refuse(["wearer", key], "Wearer and fixed dimensions cannot share a provider.");
    else {
      authored.set(key, value);
      activeInputs.add(key);
    }
  }
  const choiceInput = measured ? { ...draw, fixed: Object.fromEntries(authored) } : draw;
  const unavailable: Set<string> = new Set();
  for (const [axis, { name, option }] of chooseModelOptions(choiceInput, random, errors, unavailable)) {
    options.set(axis, name);
    for (const [key, value] of Object.entries(option.fixed ?? {}).sort(compare)) {
      if (value === undefined) continue;
      if (Object.hasOwn(draw.wearer ?? {}, key) || (authored.get(key) !== undefined && authored.get(key) !== value))
        refuse(["choices", axis, "options", name, "fixed", key], "Conflicting authored measurements.");
      else authored.set(key, value);
      activeInputs.add(key);
    }
    for (const [key, limit] of Object.entries(option.limits ?? {}).sort(compare)) {
      if (!limit) continue;
      if (bounds.has(key)) refuse(["choices", axis, "options", name, "limits", key], "Multiple measurement limits.");
      else bounds.set(key, limit);
    }
    for (const [key, value] of Object.entries(option.figures ?? {}).sort(compare)) {
      if (value === undefined) continue;
      if (values.has(key) || !Object.hasOwn(draw.units, key)) refuse(["choices", axis], `Conflicting figure ${key}`);
      values.set(key, value);
      figures.set(key, name);
    }
    for (const [key, band] of Object.entries(option.bands ?? {}).sort(compare)) if (band) raw.set(key, band);
    for (const [key, law] of Object.entries(option.laws ?? {}).sort(compare)) if (law) laws.set(key, law);
    for (const [key, band] of Object.entries(option.narrows ?? {}).sort(compare))
      if (band) narrows.set(key, [...(narrows.get(key) ?? []), band]);
  }
  for (const [name, unit] of Object.entries(draw.units).sort(compare)) {
    const spec: IAutoMovieModelBand | IAutoMovieModelFigures | undefined = raw.get(name);
    const limit: IAutoMovieModelLimit | undefined = bounds.get(name);
    const fixed: number | undefined = authored.get(name);
    if (Object.hasOwn(draw.wearer ?? {}, name) && (spec || laws.has(name) || values.has(name) || narrows.has(name))) {
      refuse(["wearer", name], "Wearer dimensions cannot have another provider.");
      continue;
    }
    if (limit && (spec || laws.has(name) || values.has(name))) {
      refuse(["limits", name], "A limit conflicts with another source for this measurement.");
      continue;
    }
    if (values.has(name)) {
      if (fixed !== undefined) refuse(["fixed", name], "A selected option fixes this measurement.");
      continue;
    }
    if (limit) {
      if (fixed === undefined) {
        if (limit.required) refuse(["fixed", name], `Supply the required measurement from ${limit.source}`);
        continue;
      }
      values.set(name, fixed);
      limits.set(name, limit);
      continue;
    }
    if (!spec) {
      if (unavailable.has(name) && !laws.has(name) && !activeInputs.has(name)) {
        blocked.add(name);
        continue;
      }
      if (fixed !== undefined) {
        if (laws.has(name) || (!activeInputs.has(name) && inactive(draw.choices ?? {}, name)))
          refuse(["fixed", name], "A law owns the quantity or its option is inactive.");
        else values.set(name, fixed);
      }
      continue;
    }
    try {
      const band: IAutoMovieModelBand = { ...modelBand(spec) };
      for (const narrow of narrows.get(name) ?? []) {
        modelBand(narrow);
        if (narrow.unit !== unit) throw new RangeError("Narrowing uses the wrong unit");
        band.minimum = Math.max(band.minimum, narrow.minimum);
        band.maximum = Math.min(band.maximum, narrow.maximum);
        if (narrow.whole) band.whole = true;
      }
      if (band.unit !== unit || !band.source || band.minimum > band.maximum ||
        (band.whole && (!Number.isSafeInteger(band.minimum) || !Number.isSafeInteger(band.maximum))))
        throw new RangeError("Invalid range, count or unit");
      if (fixed !== undefined) {
        if (fixed < band.minimum || fixed > band.maximum || (band.whole && !Number.isSafeInteger(fixed))) {
          refuse(["fixed", name], `Value outside ${band.source}`);
          continue;
        }
        values.set(name, fixed);
      }
      bands.set(name, band);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      refuse(["bands", name], error.message);
    }
  }
  const rows: IAutoMovieModelConstraint[] = (draw.constraints ?? []).filter(
    (row: IAutoMovieModelConstraint): boolean => Object.keys(row.terms).every(
      (key: string): boolean => values.has(key) || bands.has(key),
    ),
  );
  for (const [name, band] of bands) {
    if (values.has(name)) continue;
    try {
      const [low, high] = constrainDraw(name, band, rows, values, bands);
      let value: number = low;
      if (low !== high && draw.seed === undefined && draw.unseeded === "midpoint") {
        // Opposite signs keep the sum exact for safe integers. For like
        // signs the difference is safe even at the last adjacent integers.
        if (band.whole) value = low < 0 && high > 0
          ? Math.ceil((low + high) / 2) || 0
          : low + Math.ceil((high - low) / 2);
        else {
          const sum: number = low + high;
          // Sum of large like-sign bounds can overflow to Infinity.
          value = Math.abs(sum) === Infinity ? low / 2 + high / 2 : sum / 2;
        }
      } else if (low !== high) {
        const u: number = random("dimension", name);
        value = band.whole ? low + Math.floor(u * (high - low + 1)) : low + u * (high - low);
      }
      if (value < low || value > high) throw new RangeError("Nonrepresentable measurement");
      values.set(name, value);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      refuse(["bands", name], error.message);
    }
  }
  for (const [name, law] of laws) {
    if (!law || values.has(name) || bands.has(name)) continue;
    try {
      measure(name);
    } catch (error) {
      if (error === blocked) {
        blocked.add(name);
        continue;
      }
      if (!(error instanceof RangeError)) throw error;
      refuse(["laws", name], error.message);
    }
  }
  for (const [name, limit] of limits) {
    const fixed: number = values.get(name)!;
    const bound = (key: string | number | null): number | null => {
      if (typeof key !== "string") return key;
      const seen: Set<string> = new Set([key]);
      for (const current of seen)
        for (const child of dependencies.get(current) ?? []) seen.add(child);
      if (blocked.has(key)) throw blocked;
      if (seen.has(name) || draw.units[key] !== limit.unit || !values.has(key))
        throw new RangeError(`Invalid dependent bound ${key}`);
      return values.get(key)!;
    };
    try {
      const minimum: number | null = bound(limit.minimum);
      const maximum: number | null = bound(limit.maximum);
      if (limit.unit !== draw.units[name] || !limit.source || (minimum !== null && maximum !== null &&
        (minimum > maximum || (minimum === maximum && limit.open))))
        throw new RangeError("Inconsistent measurement limit.");
      if ((minimum !== null && (fixed < minimum ||
        (fixed === minimum && (limit.open === "minimum" || limit.open === "both")))) ||
        (maximum !== null && (fixed > maximum ||
        (fixed === maximum && (limit.open === "maximum" || limit.open === "both")))))
        errors.push({ ...familyFinding("model.draw", "range", ["fixed", name], fixed,
          `Value outside ${limit.source}`, "Choose a value in the resolved interval."),
          feasible: { kind: "range", minimum, maximum, unit: limit.unit,
            ...(limit.open ? { open: limit.open } : {}) } });
    } catch (error) {
      if (error === blocked) continue;
      if (!(error instanceof RangeError)) throw error;
      refuse(["limits", name], error.message);
    }
  }
  for (const [index, row] of (draw.constraints ?? []).entries()) {
    const terms = Object.entries(row.terms).sort(compare);
    if (terms.some(([name]) => blocked.has(name) || (!values.has(name) && inactive(draw.choices ?? {}, name)))) continue;
    let total: number = 0;
    for (const [name, factor] of terms)
      if (factor) total += factor * values.get(name)!;
    // Weighted sum of dimensions can overflow to Infinity.
    if (Math.abs(total) === Infinity || total < (row.minimum ?? -Infinity) || total > (row.maximum ?? Infinity))
      refuse(["constraints", index], row.reason, `Correct ${terms.filter(([, factor]) => factor)
        .map(([name]) => name).join(", ")} in ${draw.family}.`);
  }
  return errors.length ? { success: false, value: null, errors } : { success: true, value: {
    dimensions: Object.fromEntries(values), provenance: {
      bands: Object.fromEntries(bands), models: Object.fromEntries(options),
      figures: Object.fromEntries(figures), units: draw.units,
    },
  } };

  function measure(name: string): IModelMeasure {
    if (blocked.has(name)) throw blocked;
    const unit: AutoMovieModelUnit | undefined = draw.units[name];
    if (unit === undefined || !Object.hasOwn(draw.units, name)) throw new RangeError(`Unknown dimension ${name}`);
    const value: number | undefined = values.get(name);
    if (value !== undefined) return { value, unit };
    const law: Law | undefined = laws.get(name);
    if (!law) throw new RangeError(`Unavailable input ${name}`);
    if (visiting.has(name)) throw new RangeError(`Cyclic dimension ${name}`);
    visiting.add(name);
    try {
      const inputs: Set<string> = new Set();
      dependencies.set(name, inputs);
      const resolve = (field: string): IModelMeasure => {
        inputs.add(field);
        return measure(field);
      };
      const result: IModelMeasure = "source" in law ? modelLaw(law, resolve)
        : "type" in law ? modelMeasure(law, resolve)
        : modelArithmetic(law, (q: Quantity): IModelMeasure => {
          if (q.model) throw new RangeError("Draw arithmetic only reads local dimensions");
          return resolve(q.dimension);
        });
      // Law or arithmetic evaluation can overflow to Infinity.
      if (Math.abs(result.value) === Infinity) throw new RangeError(`Nonfinite dimension ${name}`);
      if (result.unit !== undefined && result.unit !== unit) throw new RangeError(`Expected ${unit} for ${name}`);
      values.set(name, result.value);
      if ("source" in law) figures.set(name, law.source);
      return { value: result.value, unit };
    } finally {
      visiting.delete(name);
    }
  }

  function random(kind: string, name: string): number {
    if (draw.seed === undefined) throw new RangeError(`Supply a seed or a fixed ${name}`);
    return createRandom(deriveSeed(String(draw.seed), draw.family, kind, name)).float(0);
  }

  function inactive(choices: Readonly<Record<string, Choice>>, name: string): boolean {
    for (const choice of Object.values(choices))
      for (const option of Object.values(choice.options))
        if (option.bands?.[name] || option.figures?.[name] !== undefined || option.laws?.[name] ||
          option.limits?.[name] || option.fixed?.[name] !== undefined ||
          inactive(option.choices ?? {}, name)) return true;
    return false;
  }

  function refuse(
    path: (string | number)[], reason: string,
    fix: string = `Correct the named measurement or option in ${draw.family}.`,
  ): void {
    if (typeof path[1] === "string" && ["fixed", "bands", "laws", "limits", "wearer"].includes(String(path[0])))
      blocked.add(path[1]);
    errors.push(familyFinding("model.draw", "range", path, null, reason, fix));
  }

  // Record order is immaterial to compiler content identity.
  function compare(a: readonly [string, unknown], b: readonly [string, unknown]): number {
    return a[0] < b[0] ? -1 : a[0] === b[0] ? 0 : 1;
  }
}
