import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypePoloMallet } from "../../sport/AutoMovieArchetypePoloMallet";
import { AutoMovieArchetypePoloMalletData } from "./AutoMovieArchetypePoloMalletData";

/*
 * The recipe values AutoMovieArchetypePoloMallet publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace PoloMalletRecipe {
  /* The cane shaft's diameter, metres: an estimate. */
  export const CANE: number = 0.014;

  /* The grip's length, metres: an estimate. */
  export const GRIP_LENGTH: number = 0.2;

  /* The sling loop's height, metres: an estimate, wide enough for a wrist. */
  export const SLING: number = 0.12;

  /* Each dimension's unit. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypePoloMallet.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    length: "m",
    headLength: "m",
    headDiameter: "m",
    gripDiameter: "m",
    mass: "kg",
  };

  /* The band of each free dimension. */
  export const BANDS: Readonly<
    Record<AutoMovieArchetypePoloMallet.Dimension, IAutoMovieArchetypeBand>
  > = {
    length: AutoMovieArchetypeBand.metres(
      48 * AutoMovieArchetypeUnits.INCH,
      54 * AutoMovieArchetypeUnits.INCH,
      `polo mallets are sold from 48 to 54 in by the pony's height; ${AutoMovieArchetypePoloMalletData.UNREAD}`,
      true,
    ),
    headLength: AutoMovieArchetypeBand.metres(
      0.21,
      0.24,
      AutoMovieArchetypePoloMalletData.UNREAD,
      true,
    ),
    headDiameter: AutoMovieArchetypeBand.metres(
      0.045,
      0.055,
      AutoMovieArchetypePoloMalletData.UNREAD,
      true,
    ),
    gripDiameter: AutoMovieArchetypeBand.metres(
      0.025,
      0.03,
      AutoMovieArchetypePoloMalletData.UNREAD,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.45,
      0.6,
      AutoMovieArchetypePoloMalletData.UNREAD,
      true,
    ),
  };
}
