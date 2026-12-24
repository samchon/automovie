import type { IAutoMovieModelShapePattern } from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { grownForms } from "./grownForms";
import { latticeForms } from "./latticeForms";

/** Copy the forms of one element by a rule that needs no other part. */
export function patternForms(
  { element, rule }: IAutoMovieModelShapePattern.ICopies, physical: boolean, forms: readonly IModelForm[],
  tell: (field: string, reason: string) => void,
): IModelForm[] {
  switch (rule.type) {
    case "lattice":
      return latticeForms(element, rule, physical, forms);
    case "growth":
      return grownForms(rule, physical, forms, tell);
    case "scatter":
      throw new RangeError(
      "Scattered copies lie on another part or an axis and cannot stand by themselves",
    );
  }
}
