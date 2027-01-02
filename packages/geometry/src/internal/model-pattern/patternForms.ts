import type { IAutoMovieModelShapePattern } from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import type { IGrowthEnvelope } from "../model-vegetation/IGrowthEnvelope";
import { grownForms } from "./grownForms";
import { latticeForms } from "./latticeForms";

/** Copy the forms of one element by a rule that needs no other part. */
export function patternForms(
  { element, rule }: IAutoMovieModelShapePattern.ICopies, physical: boolean, forms: readonly IModelForm[],
  tell: (field: string, reason: string) => void,
  envelope?: IGrowthEnvelope,
  moments: boolean = true,
): IModelForm[] {
  switch (rule.type) {
    case "lattice":
      return latticeForms(element, rule, physical, forms, tell, moments);
    case "growth":
      return grownForms(rule, physical, forms, tell, envelope, moments);
    case "scatter":
      throw new RangeError(
      "Scattered copies lie on another part or an axis and cannot stand by themselves",
    );
  }
}
