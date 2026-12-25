import type {
  AutoMovieModelMaterial,
  IAutoMovieModelFriction,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { contactSubstance } from "./contactSubstance";

/**
 * The friction to go on with where nobody measured a pair: the mean of what each of the two
 * materials has against itself, or that of the one side that states it. Null where neither does.
 *
 * It is the rule of `IAutoMovieRigMaterial`, so a question to a model and a staging agree.
 */
export function assumedFriction(
  contact: AutoMovieModelMaterial, support: AutoMovieModelMaterial,
): IAutoMovieModelProducts.IFriction | null {
  const rows: IAutoMovieModelFriction[] = [contact, support].map(contactSubstance)
    .flatMap(({ id, friction }) => friction?.find(({ against }) => against === id) ?? []);
  if (!rows.length) return null;
  const mean = (field: "static" | "kinetic"): number => rows.reduce((
    sum,
    row,
  ) => sum + row[field], 0) /
    rows.length;
  return {
    static: mean("static"),
    kinetic: mean("kinetic"),
    source: `Assumed from ${rows.map(({ against, source }) => `${against} on ${against} (${source})`).join(" and ")}`,
  };
}
