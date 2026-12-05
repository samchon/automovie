import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeWeaponLoop } from "../../weapons/AutoMovieArchetypeWeaponLoop";

/** The band of each free dimension a ring leaves, by kind. */
export const WEAPON_LOOP_BANDS: Readonly<
  Record<
    AutoMovieArchetypeWeaponLoop.Kind,
    Readonly<
      Partial<
        Record<
          AutoMovieArchetypeWeaponLoop.Dimension,
          IAutoMovieArchetypeBand
        >
      >
    >
  >
> = {
  belt: {
    length: AutoMovieArchetypeBand.metres(
      0.025,
      0.04,
      "a ring's depth; the rings' pages read do not give it",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.05,
      0.12,
      "the rings' pages read give no weight",
      true,
    ),
  },
  back: {
    aperture: AutoMovieArchetypeBand.metres(
      0.075,
      0.09,
      "wider than a bat's barrel, at most 2.61 in across by the Official Baseball Rules 2024, 3.02(a); no bat sleeve's size was found",
      true,
    ),
    length: AutoMovieArchetypeBand.metres(
      0.25,
      0.35,
      "a sleeve holding a bat's barrel; no bat sleeve's size was found",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.2,
      0.5,
      "no bat sleeve's weight was found",
      true,
    ),
  },
};
