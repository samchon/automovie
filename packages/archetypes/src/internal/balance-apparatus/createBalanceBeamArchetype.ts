import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeBalanceBeam } from "../../models/gym/AutoMovieArchetypeBalanceBeam";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { withReference } from "../authored-measures/withReference";
import { BALANCE_BEAM_REFERENCE } from "./BALANCE_BEAM_REFERENCE";
import { BALANCE_BEAM_BANDS } from "./BALANCE_BEAM_BANDS";
import { BALANCE_BEAM_UNITS } from "./BALANCE_BEAM_UNITS";
import { declareBalanceBeam } from "./declareBalanceBeam";

/** Declare a competition balance beam. */
export function createBalanceBeamArchetype(
  params: AutoMovieArchetypeBalanceBeam.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBalanceBeam.Affordance,
  AutoMovieArchetypeBalanceBeam.Dimension
> {
  const { location, id, ...fixed } = params;
  const { bands, limits } = statedOrPublished<AutoMovieArchetypeBalanceBeam.Dimension>(
    BALANCE_BEAM_BANDS, BALANCE_BEAM_UNITS, fixed,
  );
  return declareBalanceBeam(withReference<AutoMovieArchetypeBalanceBeam.Dimension>({
    family: "balanceBeam",
    units: BALANCE_BEAM_UNITS,
    seed,
    fixed,
    limits: {
      ...limits,
      mass: authoredLimit("kg", "Weighed installed apparatus."),
    },
    bands,
    // @todo The stands must stay under a beam narrower than their posts, and a brace must
    // end on its post. It waits for geometry's relation of one end of a part to another
    // part.
    constraints: [
      { terms: { stands: 1, baseDepth: 1, length: -1 }, maximum: 0, reason: "The stands stay under the beam's length." },
      { terms: { brace: 1, postDepth: -1 }, maximum: 0, reason: "A brace meets its post's side." },
      { terms: { height: 1, sectionDepth: -1, baseHeight: -1 }, minimum: 0, reason: "The beam lies above its bases." },
    ],
  }, BALANCE_BEAM_REFERENCE), { location, id });
}
