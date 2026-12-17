import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelBand,
  IAutoMovieModelDimensions,
  IAutoMovieModelDraw,
  IAutoMovieResult,
} from "@automovie/interface";

import { deriveSeed } from "../counter-random/deriveSeed";
import type { IModelRange } from "./IModelRange";
import type { IModelRow } from "./IModelRow";
import type { IModelSelection } from "./IModelSelection";
import { admitModelValue } from "./admitModelValue";
import { collectModelRows } from "./collectModelRows";
import { createModelError } from "./createModelError";
import { drawModelValue } from "./drawModelValue";
import { narrowModelRange } from "./narrowModelRange";
import { propagateModelRows } from "./propagateModelRows";
import { refuseModelRow } from "./refuseModelRow";
import { selectModelChoice } from "./selectModelChoice";

/**
 * Select every choice, admit the author's values and draw the rest.
 *
 * Dimensions that rows couple are drawn one after another, each from the range
 * the earlier values leave it.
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
    foreign: new Set(),
    errors: [],
  };
  for (const [name, band] of Object.entries(draw.bands ?? {}))
    if (band !== undefined) selection.bands[name] = band;
  for (const [axis, choice] of Object.entries(draw.choices ?? {}))
    selectModelChoice(draw, root, axis, choice, selection);

  const { values, figures, bands, errors } = selection;
  for (const name of selection.foreign)
    if (
      draw.fixed?.[name] !== undefined &&
      !Object.hasOwn(figures, name) &&
      !Object.hasOwn(bands, name)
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

  const ranges: Map<string, IModelRange> = new Map();
  for (const [name, figure] of Object.entries(values))
    ranges.set(name, { lower: figure, upper: figure, whole: false });
  const open: string[] = [];
  for (const [name, band] of Object.entries<IAutoMovieModelBand>(bands)) {
    if (band.unit !== draw.units[name])
      throw new Error(
        `Model ${draw.family} draws ${name} in "${band.unit}", but declares it in "${draw.units[name]}"`,
      );
    const given: number | undefined = draw.fixed?.[name];
    if (given === undefined) {
      open.push(name);
      ranges.set(name, {
        lower: band.minimum,
        upper: band.maximum,
        whole: band.whole === true,
      });
      continue;
    }
    const refusal: IAutoMovieArchetypeError | null = admitModelValue(
      draw.family,
      name,
      given,
      band,
    );
    if (refusal !== null) errors.push(refusal);
    else {
      values[name] = given;
      ranges.set(name, { lower: given, upper: given, whole: false });
    }
  }
  // A refused value has no range, so the rows it belongs to are not judged.
  const rows: IModelRow[] = collectModelRows(draw.constraints ?? [], ranges);
  let broken: IModelRow | null = propagateModelRows(rows, ranges);
  for (const name of open) {
    if (broken !== null) break;
    for (const row of rows)
      for (const [index, [term]] of row.terms.entries())
        if (term === name)
          ranges.set(name, narrowModelRange(row, index, ranges));
    const range: IModelRange = ranges.get(name)!;
    const value: number = drawModelValue(root, name, range);
    values[name] = value;
    ranges.set(name, { lower: value, upper: value, whole: false });
    broken = propagateModelRows(rows, ranges);
  }
  if (broken !== null) errors.push(refuseModelRow(draw.family, broken, values));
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
