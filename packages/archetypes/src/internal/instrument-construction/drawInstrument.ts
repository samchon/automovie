import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { INSTRUMENT_BANDS } from "./INSTRUMENT_BANDS";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";
import { GUITAR_LAWS } from "./GUITAR_LAWS";

/** The dimensions of one kind of instrument, drawn from its own bands. */
export function drawInstrument(
  kind: AutoMovieArchetypeInstrument.Kind,
  params: Readonly<Partial<Omit<AutoMovieArchetypeInstrument.IParams, "kind">>>,
  seed: number | undefined,
): IAutoMovieModelDraw<
  AutoMovieArchetypeInstrument.Dimension,
  { kind: AutoMovieArchetypeInstrument.Kind }
> {
  return {
    family: "instrument",
    units: INSTRUMENT_BUILD_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          uprightPiano: { bands: INSTRUMENT_BANDS.uprightPiano },
          guitar: { bands: INSTRUMENT_BANDS.guitar, laws: GUITAR_LAWS },
          violin: { bands: INSTRUMENT_BANDS.violin },
          sideDrum: { bands: INSTRUMENT_BANDS.sideDrum },
          bugle: { bands: INSTRUMENT_BANDS.bugle },
        },
      },
    },
  };
}
