import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelBand,
  IAutoMovieModelDimensions,
  IAutoMovieModelDraw,
  IAutoMovieResult,
} from "@automovie/interface";

import { deriveSeed } from "../counter-random/deriveSeed";
import type { IModelInequality } from "./IModelInequality";
import type { IModelRange } from "./IModelRange";
import type { IModelSelection } from "./IModelSelection";
import { MODEL_ROW_FEASIBILITY } from "./MODEL_ROW_FEASIBILITY";
import { admitModelValue } from "./admitModelValue";
import { collectModelInequalities } from "./collectModelInequalities";
import { createModelError } from "./createModelError";
import { drawModelValue } from "./drawModelValue";
import { eliminateModelDimension } from "./eliminateModelDimension";
import { narrowModelBands } from "./narrowModelBands";
import { refuseModelRows } from "./refuseModelRows";
import { selectModelChoice } from "./selectModelChoice";
import { settleModelLaws } from "./settleModelLaws";

/**
 * Select every choice, admit the author's values, draw the rest and compute what
 * follows from them.
 *
 * Coupled dimensions are drawn one after another, whole numbers first. Each
 * range comes from the rows with every later dimension eliminated, so a value
 * drawn from it leaves the later ones a value too. Only whole numbers can still
 * fail, because the elimination is over real numbers.
 */
export function drawModel(
  draw: IAutoMovieModelDraw,
): IAutoMovieResult<IAutoMovieModelDimensions, IAutoMovieArchetypeError, null> {
  const root: string | null =
    draw.seed === undefined
      ? null
      : deriveSeed(String(draw.seed), "archetype", draw.family);
  const selection: IModelSelection = {
    choices: {},
    values: {},
    figures: {},
    bands: {},
    laws: {},
    unmeasured: {},
    narrows: [],
    foreign: new Set(),
    errors: [],
  };
  for (const [name, band] of Object.entries(draw.bands ?? {}))
    if (band !== undefined) selection.bands[name] = band;
  for (const [name, law] of Object.entries(draw.laws ?? {}))
    if (law !== undefined) selection.laws[name] = law;
  for (const [name, unmeasured] of Object.entries(draw.unmeasured ?? {}))
    if (
      unmeasured !== undefined &&
      !Object.hasOwn(selection.bands, name) &&
      !Object.hasOwn(selection.laws, name)
    )
      selection.unmeasured[name] = unmeasured;
  for (const [axis, choice] of Object.entries(draw.choices ?? {}))
    selectModelChoice(draw, root, axis, choice, selection);
  narrowModelBands(draw.family, selection);

  const { values, figures, bands, laws, unmeasured, errors } = selection;
  for (const name of Object.keys(laws))
    if (Object.hasOwn(figures, name) || Object.hasOwn(bands, name))
      delete laws[name];
    else if (draw.fixed?.[name] !== undefined)
      errors.push(
        createModelError({
          kind: "parameter",
          archetype: draw.family,
          axis: name,
          value: draw.fixed[name],
          reason: `${name} follows from other dimensions`,
          fix: `leave ${name} out, and fix a dimension it follows from`,
        }),
      );
  for (const name of selection.foreign)
    if (
      draw.fixed?.[name] !== undefined &&
      !Object.hasOwn(figures, name) &&
      !Object.hasOwn(bands, name) &&
      !Object.hasOwn(laws, name) &&
      !Object.hasOwn(unmeasured, name)
    )
      errors.push(
        createModelError({
          kind: "parameter",
          archetype: draw.family,
          axis: name,
          value: draw.fixed[name],
          feasible: { kind: "alternatives", values: Object.keys(bands) },
          reason: `${name} is not a dimension of this variant`,
          fix: `leave ${name} out, or choose the variant that has it`,
        }),
      );

  for (const [name, { unit, searched }] of Object.entries(unmeasured)) {
    if (unit !== draw.units[name])
      throw new Error(
        `Model ${draw.family} leaves ${name} unmeasured in "${unit}", but declares it in "${draw.units[name]}"`,
      );
    const given: number | undefined = draw.fixed?.[name];
    if (given !== undefined && Number.isFinite(given) && given > 0)
      values[name] = given;
    else
      errors.push(
        createModelError({
          kind: "parameter",
          archetype: draw.family,
          axis: name,
          value: given ?? null,
          reason:
            given === undefined
              ? `no source gives the ${name} of this variant: ${searched}`
              : `${name} of ${given} is not a positive size`,
          fix: `state ${name} yourself, a positive number${unit === "" ? "" : ` in ${unit}`}`,
        }),
      );
  }

  const open: Map<string, IModelRange> = new Map();
  for (const [name, band] of Object.entries<IAutoMovieModelBand>(bands)) {
    if (band.unit !== draw.units[name])
      throw new Error(
        `Model ${draw.family} draws ${name} in "${band.unit}", but declares it in "${draw.units[name]}"`,
      );
    const given: number | undefined = draw.fixed?.[name];
    if (given === undefined) {
      const whole: boolean = band.whole === true;
      open.set(name, {
        lower: whole ? Math.ceil(band.minimum) : band.minimum,
        upper: whole ? Math.floor(band.maximum) : band.maximum,
        whole,
      });
      continue;
    }
    const refusal: IAutoMovieArchetypeError | null = admitModelValue(
      draw.family,
      name,
      given,
      band,
    );
    if (refusal === null) values[name] = given;
    else errors.push(refusal);
  }

  const names: string[] = [...open.keys()];
  const order: string[] = [
    ...names.filter((name: string): boolean => open.get(name)!.whole),
    ...names.filter((name: string): boolean => !open.get(name)!.whole),
  ];
  // systems[k] couples only the first k open dimensions.
  const systems: IModelInequality[][] = [];
  systems[order.length] = collectModelInequalities(
    draw.constraints ?? [],
    values,
    open,
  );
  for (let k: number = order.length; k > 0; --k)
    systems[k - 1] = eliminateModelDimension(systems[k]!, order[k - 1]!);
  const broken: IModelInequality["rows"][] = [];
  for (const { equality, constant, rows } of systems[0]!)
    if (
      (equality ? -Math.abs(constant) : constant) < -MODEL_ROW_FEASIBILITY &&
      // Rows that already fail alone explain every combination with them.
      !broken.some((known): boolean => [...known].every((row) => rows.has(row)))
    ) {
      broken.push(rows);
      errors.push(refuseModelRows(draw.family, rows, values));
    }
  if (errors.length !== 0) return { success: false, value: null, errors };

  for (const [k, name] of order.entries()) {
    const range: IModelRange = { ...open.get(name)! };
    const rows: Set<IModelInequality["rows"]> = new Set();
    for (const row of systems[k + 1]!) {
      const coefficient: number | undefined = row.terms.get(name);
      if (coefficient === undefined) continue;
      let rest: number = row.constant;
      for (const [other, value] of row.terms)
        if (other !== name) rest += value * values[other]!;
      const bound: number = -rest / coefficient;
      if (row.equality || coefficient > 0)
        range.lower = Math.max(range.lower, bound);
      if (row.equality || coefficient < 0)
        range.upper = Math.min(range.upper, bound);
      rows.add(row.rows);
    }
    if (range.whole) {
      range.lower = Math.ceil(range.lower - MODEL_ROW_FEASIBILITY);
      range.upper = Math.floor(range.upper + MODEL_ROW_FEASIBILITY);
      if (range.lower > range.upper) {
        errors.push(
          refuseModelRows(
            draw.family,
            new Set([...rows].flatMap((set) => [...set])),
            values,
          ),
        );
        return { success: false, value: null, errors };
      }
    }
    values[name] = drawModelValue(root, name, range);
  }
  settleModelLaws(draw.family, selection);
  if (errors.length !== 0) return { success: false, value: null, errors };
  return {
    success: true,
    value: {
      family: draw.family,
      values,
      choices: selection.choices,
      bands,
      figures,
      units: draw.units,
    },
  };
}
