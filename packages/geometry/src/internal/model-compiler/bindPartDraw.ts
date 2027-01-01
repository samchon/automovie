import type { IAutoMoviePartCopy, IAutoMoviePartUse } from "@automovie/interface";

import { deriveNumericSeed } from "../counter-random/deriveNumericSeed";
import type { IModelDraw } from "../model-draw/IModelDraw";
import { drawModel } from "../model-draw/drawModel";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { evaluatePartExpression } from "../part-model/evaluatePartExpression";
import { setOwnProperty } from "../part-model/setOwnProperty";
import { applyChoiceOverrides } from "./applyChoiceOverrides";

/** Bind only this occurrence. A caller that already selected its draw supplies values and units. */
export function bindPartDraw(
  use: IAutoMoviePartUse, copy: IAutoMoviePartCopy | undefined,
  path: readonly string[], at: readonly (string | number)[],
  enclosing: Readonly<Record<string, number>>, units: Readonly<Record<string, string>>,
  inherited: number | undefined, bound: boolean, issues: ModelIssues,
  append: (path: readonly string[], draw: IModelDraw) => void,
) {
  // A local draw replaces both the assembly draw and its bindings.
  const own = use.draw;
  const assembly = !own && use.part.type === "assembly" ? use.part : undefined;
  const draw = own ?? assembly?.draw;
  const bindings = assembly?.bindings;
  const stated: number | undefined = copy?.seed ?? use.seed ?? draw?.seed;
  if (!draw && !use.bindings && !use.values && !copy?.values && !copy?.choices &&
      use.part.type !== "assembly" && use.part.type !== "reference")
    return { values: enclosing, units, choices: use.choices ?? {}, seed: stated, local: {} };
  const seed: number | undefined = stated ?? (inherited === undefined ? undefined
    : deriveNumericSeed(inherited, ...path));
  const local: Record<string, number> = {};
  for (const [name, expression] of Object.entries(bindings ?? {})) {
    const bindingPath = [...at, "part", "bindings", name];
    if (!draw || !Object.hasOwn(draw.units, name)) {
      issues.tell("model.bind", "reference", bindingPath, `No assembly draw quantity named "${name}".`, name);
      continue;
    }
    const value = issues.attempt("model.bind", bindingPath, () =>
      evaluatePartExpression(expression, enclosing, units, draw.units[name]));
    if (value !== undefined) setOwnProperty(local, name, value);
  }
  for (const [name, expression] of Object.entries(use.bindings ?? {})) {
    const value = issues.attempt("model.bind", [...at, "bindings", name], () =>
      evaluatePartExpression(expression, enclosing, units, draw?.units[name]));
    if (value !== undefined) setOwnProperty(local, name, value);
  }
  const fixed = { ...draw?.fixed, ...local, ...use.values, ...copy?.values };
  const choices = { ...use.choices, ...copy?.choices };
  const selected = draw && !bound && use.part.type !== "reference"
    ? issues.take(drawModel({
        ...draw, fixed, seed,
        ...(draw.choices && Object.keys(choices).length && {
          choices: applyChoiceOverrides(draw.choices, choices),
        }),
      }, undefined, "axis"), own ? [...at, "draw"] : [...at, "part", "draw"])
    : undefined;
  if (selected) append(path, selected);
  const values: Record<string, number> = selected || bindings || use.bindings || use.values || copy?.values || draw?.fixed
    ? { ...enclosing } : enclosing;
  for (const [name, value] of Object.entries(fixed))
    if (typeof value === "number") setOwnProperty(values, name, value);
  if (selected)
    for (const [name, value] of Object.entries(selected.dimensions))
      if (value !== undefined) setOwnProperty(values, name, value);
  return {
    values,
    units: draw ? { ...units, ...draw.units } : units,
    choices: selected ? { ...choices, ...selected.provenance.models } : choices,
    seed,
    local: { ...local, ...use.values, ...copy?.values },
  };
}
