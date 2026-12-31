import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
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
    Readonly<Record<"length" | "shaftDiameter" | "mass", IAutoMovieModelValue>>
  > &
    Record<
      "trailHandspike",
      Readonly<Record<"length" | "mass", IAutoMovieModelValue>>
    >
> = {
  spongeRammer: {
    length: AutoMovieArchetypeDraw.value(
      "m",
      FIELD_IMPLEMENTS_SPONGE_RAMMER.length,
      FIELD_IMPLEMENTS_SOURCE,
    ),
    shaftDiameter: AutoMovieArchetypeDraw.value(
      "m",
      FIELD_IMPLEMENTS_SPONGE_RAMMER.staff,
      FIELD_IMPLEMENTS_SOURCE,
    ),
    mass: AutoMovieArchetypeDraw.value(
      "kg",
      FIELD_IMPLEMENTS_SPONGE_RAMMER.mass,
      FIELD_IMPLEMENTS_SOURCE,
    ),
  },
  worm: {
    length: AutoMovieArchetypeDraw.value(
      "m",
      FIELD_IMPLEMENTS_WORM.length,
      FIELD_IMPLEMENTS_SOURCE,
    ),
    shaftDiameter: AutoMovieArchetypeDraw.value(
      "m",
      FIELD_IMPLEMENTS_WORM.staff,
      FIELD_IMPLEMENTS_SOURCE,
    ),
    mass: AutoMovieArchetypeDraw.value(
      "kg",
      FIELD_IMPLEMENTS_WORM.mass,
      FIELD_IMPLEMENTS_SOURCE,
    ),
  },
  trailHandspike: {
    length: AutoMovieArchetypeDraw.value(
      "m",
      FIELD_IMPLEMENTS_HANDSPIKE.length,
      FIELD_IMPLEMENTS_SOURCE,
    ),
    mass: AutoMovieArchetypeDraw.value(
      "kg",
      FIELD_IMPLEMENTS_HANDSPIKE.mass,
      FIELD_IMPLEMENTS_SOURCE,
    ),
  },
};
