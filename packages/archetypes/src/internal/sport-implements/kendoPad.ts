import type { IAutoMovieModelYield } from "@automovie/interface";

import type { AutoMovieArchetypeKendoArmour } from "../../models/sport/equipment/AutoMovieArchetypeKendoArmour";
import { KENDO_ARMOUR_DENSITIES } from "./KENDO_ARMOUR_DENSITIES";

/**
 * What every quilted part of a piece shares: its color, its weight beside the
 * other materials and, where its author measured it, how it gives way to a
 * strike.
 */
export function kendoPad(params: AutoMovieArchetypeKendoArmour.IParams): {
  readonly color: string;
  readonly density: number;
  readonly yields?: IAutoMovieModelYield;
} {
  return {
    color: INDIGO,
    density: params.densities?.pad ?? KENDO_ARMOUR_DENSITIES.pad,
    ...(params.padding === undefined
      ? {}
      : { yields: { type: "squeeze", ...params.padding } }),
  };
}

/** The indigo of the armour's quilted cotton. */
const INDIGO: string = "#27304a";
