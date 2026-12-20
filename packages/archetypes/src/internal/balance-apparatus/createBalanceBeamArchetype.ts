import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeBalanceBeam } from "../../models/gym/AutoMovieArchetypeBalanceBeam";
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
  return declareBalanceBeam({
    family: "balanceBeam",
    units: BALANCE_BEAM_UNITS,
    seed,
    fixed,
    limits: {
      mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Weighed installed apparatus." },
    },
    bands: BALANCE_BEAM_BANDS,
  }, { location, id });
}
