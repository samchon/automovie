import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeMobilityAid } from "../../props/AutoMovieArchetypeMobilityAid";

/**
 * The maker's offset cane, read.
 */
const CANE: string =
  "Drive Medical offset handle aluminium cane: handle height adjusts from 30 to 39 in, 3/4 in diameter (https://shop.drivemedical.com/us/en/products/mobility/canes/offset/offset-handle-aluminum-canes/p/477-1)";

/**
 * A retailer's weight of that cane, seen only in search results.
 */
const CANE_MASS: string =
  "a retailer's 0.85 lb for the Drive offset cane, seen only in search results";

/**
 * Drive Medical's two-button folding walker, read.
 */
const WALKER: string =
  "Drive Medical deluxe two-button folding walker sheet: handle heights 32 to 39 and 25 to 32.25 in, overall width 24 in, weights 7.5, 7.5 and 7 lb for items 10210-1, 10210-4ASM and 10211-4ASM (https://shop.drivemedical.com/us/en/products/mobility/walkers/push-button/deluxe-folding-walker-two-button-with-5-wheels/p/10210-1/downloadPdf); its 18 in base depth seen only in search results";

/**
 * Provita's Premium Care infusion stand, read in the maker's catalogue.
 */
const PROVITA: string =
  "Provita Infusion stands catalogue, Premium Care I-PRE003 / I-PRE013 (p. 16): regulating range 1,430 to 2,260 mm, tube diameter 33.7 / 25 mm, outer tube 1,200 mm, base diameter 630 mm, base leg profile 33.7 mm, castors 75 mm, four hooks, base weight 8.9 kg, total weight 12 kg (https://medtehural.ru/images/madcat2_24/provita_Infusion%20Stands.pdf); the same tubes, range and hooks on Provita's I-PRE013 listing (https://www.medicalexpo.com/prod/provita-medical/product-69770-2808357.html)";

/**
 * The handle diameters hands rated most comfortable in a power grip.
 */
const POWER: string =
  "Kong and Lowe 2005, Int J Ind Ergon 35:495, handles of 30 to 40 mm rated most comfortable (https://stacks.cdc.gov/view/cdc/197408), applied to a walker's frame, whose tube no maker read sizes";

/*
 * The recipe values AutoMovieArchetypeMobilityAid publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/**
 * The infusion stand's read construction, metres and kilograms: its castors'
 * and base legs' diameters, its outer tube's length, its inner tube's
 * diameter and its weighted base's mass, Provita's I-PRE003 / I-PRE013; its
 * five legs are counted in the catalogue's photographs of the stand (pp. 13
 * and 16), as its text states no count.
 */
const STAND: Readonly<AutoMovieArchetypeMobilityAid.IStand> = {
  legs: 5,
  castor: 0.075,
  leg: 0.0337,
  outer: 1.2,
  inner: 0.025,
  base: 8.9,
};

/**
 * The cane's offset handle, forward of the shaft, metres: the 120 mm CCOHS
 * recommends for a tool handle
 * (https://www.ccohs.ca/oshanswers/ergonomics/handtools/tooldesign.html), the
 * length a hand closes round.
 */
const HANDLE: number = 0.12;

/** Each dimension's unit, which its band and any model's figure for it share. */
const UNITS: Readonly<
  Record<
    AutoMovieArchetypeMobilityAid.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  height: "m",
  diameter: "m",
  width: "m",
  depth: "m",
  mass: "kg",
};

/**
 * Each kind's models whole, the default first: the adult walker 7.5 lb and
 * the junior 7 lb, the sheet's weights in the order of its item rows
 * (https://shop.drivemedical.com/us/en/products/mobility/walkers/push-button/deluxe-folding-walker-two-button-with-5-wheels/p/10210-1/downloadPdf).
 */
const MODELS: Readonly<{
  [K in AutoMovieArchetypeMobilityAid.Kind]?: Readonly<
    Record<
      AutoMovieArchetypeMobilityAid.IKindModels[K],
      AutoMovieArchetypeMobilityAid.Figures
    >
  >;
}> = {
  walker: {
    adult: { mass: 7.5 * AutoMovieArchetypeUnits.POUND },
    junior: { mass: 7 * AutoMovieArchetypeUnits.POUND },
  },
};

/**
 * Each walker model's own handle height range, metres: the sheet's 32 to 39
 * in for the adult and 25 to 32.25 in for the junior.
 */
const HANDLE_HEIGHTS: Readonly<
  Partial<
    Record<AutoMovieArchetypeMobilityAid.Model, IAutoMovieArchetypeBand>
  >
> = {
  adult: AutoMovieArchetypeBand.metres(
    32 * AutoMovieArchetypeUnits.INCH,
    39 * AutoMovieArchetypeUnits.INCH,
    `${WALKER}: the adult handle heights`,
  ),
  junior: AutoMovieArchetypeBand.metres(
    25 * AutoMovieArchetypeUnits.INCH,
    32.25 * AutoMovieArchetypeUnits.INCH,
    `${WALKER}: the junior handle heights`,
  ),
};

/** The band of each free dimension, by kind. */
const BANDS: Readonly<
  Record<
    AutoMovieArchetypeMobilityAid.Kind,
    Readonly<
      Partial<
        Record<
          AutoMovieArchetypeMobilityAid.Dimension,
          IAutoMovieArchetypeBand
        >
      >
    >
  >
> = {
  cane: {
    height: AutoMovieArchetypeBand.metres(
      30 * AutoMovieArchetypeUnits.INCH,
      39 * AutoMovieArchetypeUnits.INCH,
      CANE,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.75 * AutoMovieArchetypeUnits.INCH,
      0.75 * AutoMovieArchetypeUnits.INCH,
      CANE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.85 * AutoMovieArchetypeUnits.POUND,
      0.85 * AutoMovieArchetypeUnits.POUND,
      CANE_MASS,
      true,
    ),
  },
  walker: {
    width: AutoMovieArchetypeBand.metres(
      24 * AutoMovieArchetypeUnits.INCH,
      24 * AutoMovieArchetypeUnits.INCH,
      WALKER,
    ),
    depth: AutoMovieArchetypeBand.metres(
      18 * AutoMovieArchetypeUnits.INCH,
      18 * AutoMovieArchetypeUnits.INCH,
      WALKER,
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.03,
      0.04,
      POWER,
      true,
    ),
  },
  infusionStand: {
    height: AutoMovieArchetypeBand.metres(
      1.43,
      2.26,
      PROVITA,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.0337,
      0.0337,
      PROVITA,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.63,
      0.63,
      PROVITA,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      12,
      12,
      PROVITA,
    ),
  },
};

export const MobilityAidRecipe = {
  STAND,
  HANDLE,
  UNITS,
  MODELS,
  HANDLE_HEIGHTS,
  BANDS,
} as const;
