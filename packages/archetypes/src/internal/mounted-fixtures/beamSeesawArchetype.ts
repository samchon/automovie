import type { AutoMovieArchetypeSeesaw } from "../../architecture/structure/AutoMovieArchetypeSeesaw";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { declareSeesawBeam } from "./declareSeesawBeam";

/** Compile the rocking beam of one seesaw. */
export function beamSeesawArchetype(
  seesaw: Pick<
    AutoMovieArchetype<
      AutoMovieArchetypeSeesaw.Affordance,
      AutoMovieArchetypeSeesaw.Dimension
    >,
    "dimensions"
  >,
): AutoMovieArchetype<
  AutoMovieArchetypeSeesaw.BeamAffordance,
  AutoMovieArchetypeSeesaw.BeamDimension
> {
  return requireStockArchetype(
    AutoMovieArchetype.compile(declareSeesawBeam(seesaw.dimensions.length!)),
  );
}
