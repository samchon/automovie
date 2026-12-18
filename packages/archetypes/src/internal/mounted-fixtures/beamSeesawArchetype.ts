import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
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
