import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeKendoArmour } from "../../sport/equipment/AutoMovieArchetypeKendoArmour";
import { KENDO_ARMOUR_UNREAD_SOURCE } from "../wearable-geometry/KENDO_ARMOUR_UNREAD_SOURCE";

/** The band of each free kendo armour dimension, by kind; all estimates. */
export const KENDO_ARMOUR_BANDS: Readonly<
  Record<
    AutoMovieArchetypeKendoArmour.Kind,
    Readonly<
      Record<AutoMovieArchetypeKendoArmour.Dimension, IAutoMovieArchetypeBand>
    >
  >
> = {
  men: {
    width: AutoMovieArchetypeBand.metres(
      0.24,
      0.27,
      KENDO_ARMOUR_UNREAD_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.3,
      0.34,
      KENDO_ARMOUR_UNREAD_SOURCE,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.26,
      0.3,
      KENDO_ARMOUR_UNREAD_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1.2,
      1.8,
      KENDO_ARMOUR_UNREAD_SOURCE,
      true,
    ),
  },
  do: {
    width: AutoMovieArchetypeBand.metres(
      0.36,
      0.42,
      KENDO_ARMOUR_UNREAD_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.4,
      0.46,
      KENDO_ARMOUR_UNREAD_SOURCE,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.06,
      0.1,
      KENDO_ARMOUR_UNREAD_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1.2,
      2,
      KENDO_ARMOUR_UNREAD_SOURCE,
      true,
    ),
  },
  kote: {
    width: AutoMovieArchetypeBand.metres(
      0.1,
      0.12,
      KENDO_ARMOUR_UNREAD_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.3,
      0.36,
      KENDO_ARMOUR_UNREAD_SOURCE,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.09,
      0.11,
      KENDO_ARMOUR_UNREAD_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.25,
      0.4,
      KENDO_ARMOUR_UNREAD_SOURCE,
      true,
    ),
  },
  tare: {
    width: AutoMovieArchetypeBand.metres(
      0.4,
      0.48,
      KENDO_ARMOUR_UNREAD_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.22,
      0.27,
      KENDO_ARMOUR_UNREAD_SOURCE,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.02,
      0.04,
      KENDO_ARMOUR_UNREAD_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.5,
      0.9,
      KENDO_ARMOUR_UNREAD_SOURCE,
      true,
    ),
  },
};
