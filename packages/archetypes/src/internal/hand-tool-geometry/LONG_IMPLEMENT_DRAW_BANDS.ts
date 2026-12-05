import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { FIELD_IMPLEMENTS } from "./FIELD_IMPLEMENTS";
import { FOREST_AXE_BANDS } from "./FOREST_AXE_BANDS";
import { LongImplementDrawData } from "./LongImplementDrawData";
import { THROWERS_BANDS } from "../handheld-accessories/THROWERS_BANDS";

import type { LongImplementDrawKind } from "./LongImplementDrawKind";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";

/**
 * The band of each free dimension, by kind; an axe and a handspike have no
 * drawn shaft diameter, a broom, a mop, a shovel, a fishing rod and a field
 * gun's implements no head of their own sizes.
 */
export const LONG_IMPLEMENT_DRAW_BANDS: Readonly<
  Record<LongImplementDrawKind, Readonly<Partial<Record<LongImplementDrawDimension, IAutoMovieArchetypeBand>>>>
> = {
  sling: THROWERS_BANDS.sling,
  atlatl: THROWERS_BANDS.atlatl,
  spongeRammer: FIELD_IMPLEMENTS.BANDS.spongeRammer,
  worm: FIELD_IMPLEMENTS.BANDS.worm,
  trailHandspike: FIELD_IMPLEMENTS.BANDS.trailHandspike,
  forestAxe: FOREST_AXE_BANDS,
  fishingRod: {
    shaftDiameter: AutoMovieArchetypeBand.metres(
      0.032,
      0.038,
      "no rod grip diameter was found; the lower end of the 32 to 51 mm power grip band of NIOSH 2004-164 (https://www.cdc.gov/niosh/docs/2004-164/pdfs/2004-164.pdf), applied to a rod's grip",
      true,
    ),
  },
  broom: {
    length: AutoMovieArchetypeBand.metres(
      60 * AutoMovieArchetypeUnits.INCH,
      60 * AutoMovieArchetypeUnits.INCH + 0.08,
      `${LongImplementDrawData.HANDLES}; the head adds 8 cm`,
      true,
    ),
    shaftDiameter: AutoMovieArchetypeBand.metres(
      (15 / 16) * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeUnits.INCH,
      LongImplementDrawData.HANDLES,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.5,
      0.9,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  mop: {
    length: AutoMovieArchetypeBand.metres(
      54 * AutoMovieArchetypeUnits.INCH,
      54 * AutoMovieArchetypeUnits.INCH + 0.03,
      `${LongImplementDrawData.HANDLES}; the head adds 3 cm`,
      true,
    ),
    shaftDiameter: AutoMovieArchetypeBand.metres(
      (15 / 16) * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeUnits.INCH,
      LongImplementDrawData.HANDLES,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.5,
      0.9,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  shovel: {
    length: AutoMovieArchetypeBand.metres(
      41.5 * AutoMovieArchetypeUnits.INCH,
      46 * AutoMovieArchetypeUnits.INCH,
      LongImplementDrawData.SHOVEL,
      true,
    ),
    shaftDiameter: AutoMovieArchetypeBand.metres(
      0.032,
      0.038,
      "no shovel shaft diameter was found; the lower end of the 32 to 51 mm power grip band of NIOSH 2004-164 (https://www.cdc.gov/niosh/docs/2004-164/pdfs/2004-164.pdf)",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      4.5 * AutoMovieArchetypeUnits.POUND,
      5.6 * AutoMovieArchetypeUnits.POUND,
      LongImplementDrawData.SHOVEL,
      true,
    ),
  },
};
