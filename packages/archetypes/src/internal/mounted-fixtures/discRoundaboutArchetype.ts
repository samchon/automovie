import type { AutoMovieArchetypeRoundabout } from "../../architecture/structure/AutoMovieArchetypeRoundabout";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { declareRoundaboutDisc } from "./declareRoundaboutDisc";

/** Compile the turning disc of one roundabout. */
export function discRoundaboutArchetype(
  roundabout: Pick<
    AutoMovieArchetype<
      AutoMovieArchetypeRoundabout.Affordance,
      AutoMovieArchetypeRoundabout.Dimension
    >,
    "dimensions"
  >,
): AutoMovieArchetype<
  AutoMovieArchetypeRoundabout.DiscAffordance,
  AutoMovieArchetypeRoundabout.DiscDimension
> {
  const { radius, height } = roundabout.dimensions;
  return requireStockArchetype(
    AutoMovieArchetype.compile(declareRoundaboutDisc(radius!, height!)),
  );
}
