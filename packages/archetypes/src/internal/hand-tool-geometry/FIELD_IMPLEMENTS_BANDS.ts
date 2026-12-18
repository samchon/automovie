import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { FIELD_IMPLEMENTS_HANDSPIKE } from "./FIELD_IMPLEMENTS_HANDSPIKE";
import { FIELD_IMPLEMENTS_SOURCE } from "./FIELD_IMPLEMENTS_SOURCE";
import { FIELD_IMPLEMENTS_SPONGE_RAMMER } from "./FIELD_IMPLEMENTS_SPONGE_RAMMER";
import { FIELD_IMPLEMENTS_WORM } from "./FIELD_IMPLEMENTS_WORM";

/**
 * Each implement's bands: its read length, its staff where it has one, and
 * its weight; a handspike's diameter follows from its read tapers instead.
 */
export const FIELD_IMPLEMENTS_BANDS: Readonly<
  Record<
    "spongeRammer" | "worm",
    Readonly<Record<"length" | "shaftDiameter" | "mass", IAutoMovieModelBand>>
  > &
    Record<
      "trailHandspike",
      Readonly<Record<"length" | "mass", IAutoMovieModelBand>>
    >
> = {
  spongeRammer: {
    length: AutoMovieArchetypeBand.metres(
      FIELD_IMPLEMENTS_SPONGE_RAMMER.length,
      FIELD_IMPLEMENTS_SPONGE_RAMMER.length,
      FIELD_IMPLEMENTS_SOURCE,
    ),
    shaftDiameter: AutoMovieArchetypeBand.metres(
      FIELD_IMPLEMENTS_SPONGE_RAMMER.staff,
      FIELD_IMPLEMENTS_SPONGE_RAMMER.staff,
      FIELD_IMPLEMENTS_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      FIELD_IMPLEMENTS_SPONGE_RAMMER.mass,
      FIELD_IMPLEMENTS_SPONGE_RAMMER.mass,
      FIELD_IMPLEMENTS_SOURCE,
    ),
  },
  worm: {
    length: AutoMovieArchetypeBand.metres(
      FIELD_IMPLEMENTS_WORM.length,
      FIELD_IMPLEMENTS_WORM.length,
      FIELD_IMPLEMENTS_SOURCE,
    ),
    shaftDiameter: AutoMovieArchetypeBand.metres(
      FIELD_IMPLEMENTS_WORM.staff,
      FIELD_IMPLEMENTS_WORM.staff,
      FIELD_IMPLEMENTS_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      FIELD_IMPLEMENTS_WORM.mass,
      FIELD_IMPLEMENTS_WORM.mass,
      FIELD_IMPLEMENTS_SOURCE,
    ),
  },
  trailHandspike: {
    length: AutoMovieArchetypeBand.metres(
      FIELD_IMPLEMENTS_HANDSPIKE.length,
      FIELD_IMPLEMENTS_HANDSPIKE.length,
      FIELD_IMPLEMENTS_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      FIELD_IMPLEMENTS_HANDSPIKE.mass,
      FIELD_IMPLEMENTS_HANDSPIKE.mass,
      FIELD_IMPLEMENTS_SOURCE,
    ),
  },
};
