import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import { INSTRUMENT_PRODUCERS } from "./INSTRUMENT_PRODUCERS";

/** Draw and compile the instrument of the kind the params name. */
export function createInstrumentArchetype(
  params: AutoMovieArchetypeInstrument.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeInstrument.Affordance,
  AutoMovieArchetypeInstrument.Dimension
> {
  const kind: AutoMovieArchetypeInstrument.Kind = params.kind;
  if (!Object.hasOwn(INSTRUMENT_PRODUCERS, kind))
    return refuseArchetypeVariant("instrument", "kind", kind, INSTRUMENT_PRODUCERS);
  return INSTRUMENT_PRODUCERS[kind](params, seed);
}
