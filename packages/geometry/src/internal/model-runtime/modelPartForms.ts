import type { IAutoMovieModelAnchor } from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import type { IModelPlacement } from "./IModelPlacement";

/** Select the original form order and element-local frames at a structured path. */
export function modelPartForms(
  placed: IModelPlacement, part: NonNullable<IAutoMovieModelAnchor["part"]>,
): readonly IModelForm[] {
  if (typeof part === "string") return placed.forms;
  const { feature, path } = part;
  const name = placed.element.id;
  if (path.length > 1) {
    if (!placed.nested) throw new RangeError(`Part ${name} is not an assembly`);
    const selected = new Set(placed.nested.features.filter(({ source }) =>
      (feature === undefined || source.feature === feature) && source.path.length === path.length - 1 &&
      source.path.every((segment, i) => segment === path[i + 1])).map((entry) => entry.partId));
    const parts = placed.nested.model.parts;
    const forms = placed.forms.filter((_, i) => selected.has(parts[i]!.id));
    if (!forms.length)
      throw new RangeError(`Missing assembly path ${JSON.stringify(path)}`);
    return forms;
  }
  if (feature === undefined) return placed.forms;
  const i = typeof feature === "number"
    ? feature
    : placed.element.features?.[feature];
  const features = placed.bend?.forms ?? placed.forms;
  if (i === undefined || !features[i])
    throw new RangeError(`No feature ${feature} on ${name}`);
  return [features[i]!];
}
