import type { AutoMovieModelMaterial, IAutoMovieModelProducts } from "@automovie/interface";

import { physicalMaterial } from "../physical-material/physicalMaterial";

/** The pair either material states against the other, or null when neither does. */
export function modelFriction(
  contact: AutoMovieModelMaterial, support: AutoMovieModelMaterial,
): IAutoMovieModelProducts.IFriction | null {
  const a = physicalMaterial(contact);
  const b = physicalMaterial(support);
  const pair = a.friction?.find((row) => row.against === b.id) ?? b.friction?.find((row) => row.against === a.id);
  return pair ? { static: pair.static, kinetic: pair.kinetic, source: pair.source } : null;
}
