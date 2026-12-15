import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCarriage } from "../../vehicles/land/AutoMovieArchetypeCarriage";
import type { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import { buildCartCarriage } from "./buildCartCarriage";
import { buildCartConstruction } from "./buildCartConstruction";

/** Enclosed passenger carriage. */
export function createCarriageArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCarriage.Affordance,
  AutoMovieArchetypeCarriage.Dimension
> {
  return buildCartConstruction("carriage", params, seed, buildCartCarriage);
}
