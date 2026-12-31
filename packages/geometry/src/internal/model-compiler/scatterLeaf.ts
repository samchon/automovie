import type {
  IAutoMovieModelShapePattern,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import type { prepareScatterElement } from "../model-pattern/prepareScatterElement";
import { scatteredForm } from "../model-pattern/scatteredForm";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { modelAnchor } from "../model-runtime/modelAnchor";

/** A leaf supplies its own axes. Named supports belong to a model placement. */
export function scatterLeaf(
  id: string,
  rule: IAutoMovieModelShapePattern.IScatter,
  element: readonly IModelForm[],
  path: readonly (string | number)[],
  issues: ModelIssues,
  prepare: typeof prepareScatterElement,
): readonly IModelForm[] {
  const { seed, place } = rule;
  const before = issues.errors.length;
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    issues.tell("model.pattern", "range", [...path, "seed"],
      "A scatter seed must be an unsigned 32-bit integer.", seed);
  const site = [...path, "place"];
  if (place.type !== "cover" &&
      (!Number.isInteger(place.count) || place.count < 1 || place.count > 0xffffffff))
    issues.tell("model.pattern", "range", [...site, "count"],
      "A scatter count must be a positive unsigned 32-bit integer.", place.count);

  if (place.type !== "rosette") {
    issues.tell("model.pattern", "reference", [...site, "part"],
      "A scatter on twigs or a surface needs a host part outside this leaf.", place.part);
    return [];
  }
  const at = [...site, "at"];
  const missing = (name: string): never => issues.fail(
    "model.pattern", "reference", [...at, "part"],
    "A scatter axis in a leaf cannot refer to another part.", name,
  );
  const frame: IAutoMovieTransform | undefined = issues.attempt("model.pattern", at, () =>
    modelAnchor(
      place.at,
      missing,
      (name) => issues.fail("model.pattern", "reference", [...at, "contact"],
        "A scatter axis in a leaf cannot read a model contact.", name),
      () => issues.fail("model.pattern", "unsupported", [...at, "align"],
        "A scatter axis cannot depend on the bounds of the model it draws."),
      (node) => {
        if ("copy" in node && node.copy !== undefined)
          issues.fail("model.pattern", "reference", [...at, "copy"],
            "A scatter axis in a leaf has no model repeat.", String(node.copy));
        return undefined;
      },
    ));
  if (!frame || !element.length || issues.errors.length !== before) return [];
  const form = issues.attempt("model.pattern", path, () =>
    scatteredForm(id, rule, element, missing, () => frame,
      (reason) => issues.tell("model.pattern", "range", path, reason, id), prepare));
  return form ? [form] : [];
}
