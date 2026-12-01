import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeInstrument } from "../AutoMovieArchetypeInstrument";
import { INSTRUMENT_BANDS } from "../constants/INSTRUMENT_BANDS";

/*
 * The bands and build session shared by the musical instrument producers.
 */
export namespace InstrumentBuild {
  /*
   * The recorded bands for each instrument.
   */
  export const BANDS: typeof INSTRUMENT_BANDS = INSTRUMENT_BANDS;

  /*
   * Build one instrument in the original seed namespace and return its local
   * parts and contacts.
   */
  export function create<Id extends AutoMovieArchetypeInstrument.Affordance>(
    kind: AutoMovieArchetypeInstrument.Kind,
    name: string,
    params: Readonly<
      Partial<Omit<AutoMovieArchetypeInstrument.IParams, "kind">>
    >,
    seed: number | undefined,
    construct: (
      builder: AutoMovieArchetypeBuilder<
        Id,
        AutoMovieArchetypeInstrument.Dimension
      >,
      dimensions: Partial<
        Record<AutoMovieArchetypeInstrument.Dimension, number>
      >,
    ) => void,
  ): AutoMovieArchetype<Id, AutoMovieArchetypeInstrument.Dimension> {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeInstrument.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "instrument",
        AutoMovieArchetypeInstrument.UNITS,
        seed,
        params,
      );
    const dimensions: Partial<
      Record<AutoMovieArchetypeInstrument.Dimension, number>
    > = draw.dimensions(BANDS[kind], BANDS);
    const builder: AutoMovieArchetypeBuilder<
      Id,
      AutoMovieArchetypeInstrument.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: kind === "bugle" ? "metal" : "wood",
      id: params.id,
      name,
      draw,
    });
    construct(builder, dimensions);
    return builder.build(dimensions.mass!);
  }
}
