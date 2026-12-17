import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import type { IInstrumentDraw } from "./IInstrumentDraw";
import { INSTRUMENT_BANDS } from "./INSTRUMENT_BANDS";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";

/** Check the complete family before selecting a contact or publishing parts. */
export function drawInstrument(
  kind: AutoMovieArchetypeInstrument.Kind,
  params: Readonly<Partial<Omit<AutoMovieArchetypeInstrument.IParams, "kind">>>,
  seed: number | undefined,
): AutoMovieArchetype.IAdmission<IInstrumentDraw> {
  if (!Object.hasOwn(INSTRUMENT_BANDS, kind))
    return refuseArchetypeVariant("instrument", "kind", kind, INSTRUMENT_BANDS);
  const errors: IAutoMovieArchetypeError[] = [];
  const draw: IInstrumentDraw["draw"] = new AutoMovieArchetypeDrawSession(
    "instrument",
    INSTRUMENT_BUILD_UNITS,
    seed,
    params,
    errors,
  );
  const dimensions: IInstrumentDraw["dimensions"] = draw.dimensions(
    INSTRUMENT_BANDS[kind],
    INSTRUMENT_BANDS,
  );
  if (errors.length > 0) return refusedArchetypeConstruction(errors);
  return { success: true, value: { draw, dimensions } };
}
