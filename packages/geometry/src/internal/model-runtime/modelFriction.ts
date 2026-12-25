import type {
  AutoMovieModelMaterial,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { physicalMaterial } from "../physical-material/physicalMaterial";
import { contactSubstance } from "./contactSubstance";

/**
 * The pair either material states against the other, or null when neither does.
 *
 * A support known by its identifier alone may be a material that another model
 * states, so the pair is then the one its opponent has.
 */
export function modelFriction(
  contact: AutoMovieModelMaterial, support: AutoMovieModelMaterial,
): IAutoMovieModelProducts.IFriction | null {
  const a = physicalMaterial(contact);
  const b = contactSubstance(support);
  const pair = a.friction?.find((row) => row.against === b.id) ??
    b.friction?.find((
    row,
  ) => row.against === a.id);
  return pair
    ? { static: pair.static, kinetic: pair.kinetic, source: pair.source }
    : null;
}
