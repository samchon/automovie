import type { IAutoMovieModelSubstance } from "@automovie/interface";

import { physicalMaterial } from "../physical-material/physicalMaterial";
import type { ModelIssues } from "./ModelIssues";
import { checkFriction } from "./checkFriction";

/** Check a stated substance at the declaring field, retaining its usable measurements. */
export function checkModelSubstance(
  material: IAutoMovieModelSubstance,
  path: readonly (string | number)[],
  issues: ModelIssues,
): IAutoMovieModelSubstance {
  let found = physicalMaterial(material);
  const pairs = found.friction &&
    checkFriction(found.friction, [...path, "friction"], issues);
  if (pairs !== found.friction) found = { ...found, friction: pairs };
  if (found.density && found.density.value <= 0) {
    issues.tell(
      "model.material",
      "range",
      [...path, "density", "value"],
      "Expected a positive density.",
      found.density.value,
    );
    const { density: _density, ...rest } = found;
    found = rest;
  }
  if (found.scraping && !(found.scraping.power <= 0)) {
    issues.tell(
      "model.material",
      "range",
      [...path, "scraping", "power"],
      "Expected a power of the frequency of at most 0.",
      found.scraping.power,
    );
    const { scraping: _scraping, ...rest } = found;
    found = rest;
  }
  return found;
}
