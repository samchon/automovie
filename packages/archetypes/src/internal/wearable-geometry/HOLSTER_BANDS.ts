import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { HOLSTER_SLOTS } from "../costume-fittings/HOLSTER_SLOTS";
import { HOLSTER_BOX_SOURCE } from "./HOLSTER_BOX_SOURCE";
import { HOLSTER_QUIVER_SOURCE } from "./HOLSTER_QUIVER_SOURCE";
import { HOLSTER_UNREAD_SOURCE } from "./HOLSTER_UNREAD_SOURCE";

/**
 * The band of each free dimension of a carrier a ride or a blade leaves, by
 * kind, with the sources they are read at.
 */
export const HOLSTER_BANDS: Readonly<
  Record<
    AutoMovieArchetypeHolster.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeHolster.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  holster: {
    depth: AutoMovieArchetypeBand.of(
      "m",
      0.12,
      0.16,
      "pouch depth for a 102 to 119 mm barrel, an estimate",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.15,
      0.3,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  scabbard: {
    thickness: AutoMovieArchetypeBand.metres(
      0.015,
      0.025,
      HOLSTER_UNREAD_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of("kg", 0.3, 0.6, HOLSTER_UNREAD_SOURCE, true),
  },
  sheath: {
    thickness: AutoMovieArchetypeBand.metres(
      0.012,
      0.02,
      HOLSTER_UNREAD_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.05,
      0.15,
      HOLSTER_UNREAD_SOURCE,
      true,
    ),
  },
  quiver: {
    length: AutoMovieArchetypeBand.metres(
      18 * AutoMovieArchetypeUnits.INCH,
      22.5 * AutoMovieArchetypeUnits.INCH,
      HOLSTER_QUIVER_SOURCE,
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      3.5 * AutoMovieArchetypeUnits.INCH,
      3.5 * AutoMovieArchetypeUnits.INCH,
      HOLSTER_QUIVER_SOURCE,
      true,
    ),
    slots: {
      unit: "",
      minimum: 1,
      maximum: HOLSTER_SLOTS.quiver!.capacity,
      whole: true,
      source: HOLSTER_QUIVER_SOURCE,
      provisional: true,
    },
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.62,
      1.5 * AutoMovieArchetypeUnits.POUND,
      HOLSTER_QUIVER_SOURCE,
      true,
    ),
  },
  pouch: {
    length: AutoMovieArchetypeBand.metres(
      7.7 * AutoMovieArchetypeUnits.INCH,
      7.7 * AutoMovieArchetypeUnits.INCH,
      HOLSTER_BOX_SOURCE,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      1.6 * AutoMovieArchetypeUnits.INCH,
      1.6 * AutoMovieArchetypeUnits.INCH,
      HOLSTER_BOX_SOURCE,
    ),
    depth: AutoMovieArchetypeBand.metres(
      5.8 * AutoMovieArchetypeUnits.INCH,
      5.8 * AutoMovieArchetypeUnits.INCH,
      HOLSTER_BOX_SOURCE,
    ),
    width: AutoMovieArchetypeBand.metres(
      8.5 * AutoMovieArchetypeUnits.INCH,
      8.5 * AutoMovieArchetypeUnits.INCH,
      `${HOLSTER_BOX_SOURCE}: the flap's width at its bottom`,
    ),
    slots: {
      unit: "",
      minimum: 1,
      maximum: HOLSTER_SLOTS.pouch!.capacity,
      whole: true,
      source: HOLSTER_BOX_SOURCE,
    },
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.3,
      0.6,
      `${AutoMovieArchetypeBand.TYPICAL_MASS}: an empty leather box with its two tins, an estimate; no empty weight is given (searched: the 1841, 1850 and 1861 Ordnance Manuals, Colonial Williamsburg; records-cartridge-pouch.md)`,
      true,
    ),
  },
};
