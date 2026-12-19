import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageBayonet } from "../../models/weapons/AutoMovieArchetypeStageBayonet";
import { declareSocketBayonet } from "../firearm-geometry/declareSocketBayonet";

/** Compile an inert socket bayonet bored for the musket's barrel. */
export function createStageBayonetArchetype(
  params: AutoMovieArchetypeStageBayonet.IParams = {},
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageBayonet.Affordance,
  AutoMovieArchetypeStageBayonet.Dimension
> {
  return AutoMovieArchetype.compile(declareSocketBayonet(params.id));
}
