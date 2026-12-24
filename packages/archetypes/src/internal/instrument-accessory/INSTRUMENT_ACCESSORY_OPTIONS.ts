import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { INSTRUMENT_ACCESSORY_UNITS } from "./INSTRUMENT_ACCESSORY_UNITS";

/**
 * The limits of each accessory's measurements. An accessory reports a
 * measurement that only another one has.
 */
export const INSTRUMENT_ACCESSORY_OPTIONS: Readonly<
  Record<
    AutoMovieArchetypeInstrumentAccessory.Kind,
    IAutoMovieModelOption<AutoMovieArchetypeInstrumentAccessory.Dimension>
  >
> = {
  guitarStrap: {
    limits: authoredLimits(INSTRUMENT_ACCESSORY_UNITS, {
      span: "The strap's ends reach the guitar's two buttons.",
      drop: "The guitar hangs below the shoulder.",
      width: "The band spreads the load on the shoulder.",
      thickness: "The band is woven or cut from leather.",
      mass: "The strap weighs something.",
    }),
  },
  saxophoneStrap: {
    limits: authoredLimits(INSTRUMENT_ACCESSORY_UNITS, {
      neckWidth: "The loop goes round the neck.",
      neckDrop: "The loop hangs from the nape to the breastbone.",
      lead: "The hook hangs below the loop.",
      cordDiameter: "The strap is a round cord.",
      hookRadius: "The hook takes the instrument's ring.",
      mass: "The strap weighs something.",
    }),
  },
  plectrum: {
    limits: authoredLimits(INSTRUMENT_ACCESSORY_UNITS, {
      length: "The plectrum reaches from its butt to its tip.",
      width: "The fingers pinch the plectrum's wide end.",
      thickness: "The plectrum is a stiff sheet.",
      mass: "The plectrum weighs something.",
    }),
  },
};
