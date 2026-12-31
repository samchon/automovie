import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeDrinkware } from "../../../../templates/props/AutoMovieArchetypeDrinkware";

/**
 * What each vessel measures where its author says nothing, metres, kilograms
 * and shares.
 *
 * Read from a maker or a standard: the mug's height and diameter, the cup's
 * height, diameter and mass, the wine glass's height, diameter, stem and foot
 * at the middle of the standard's tolerances, and the beer bottle's neck, which
 * its crown finish gives. Everything else is estimated for a common vessel of
 * its kind.
 *
 * @reference [ITI 82245-02 diner mug 10 oz](https://www.katom.com/129-8224502.html):
 *   3.88 in high and 3.5 in across.
 * @reference [BHS tabletop SMART cup 0.18 l](https://www.bhs-tabletop.com/en-en/product/smart-cup-000675528511000000-sku-000675526811000000/):
 *   90 mm across, 55 mm high, 180 g.
 * @reference [ISO 3591:1977 tasting glass (Culina conformity sheet)](https://pim.culina.no/Documents/Memo%20filsti%20dokumenter/Samsvarserkl%C3%A6ring/Vinsmakerglass%20ISO%203591%201977.pdf):
 *   standard tasting glass profile and dimensions.
 * @reference [O-I Beer and Cider Bottle Selection 2017](https://brewersguild.org.nz/wp-content/uploads/2024/04/2017-O-I-Glass-Guide-Beer-Cider-Bottle-Selection.pdf):
 *   26 mm crown finish bottle dimensions.
 */
export const DRINKWARE_REFERENCE = {
  mug: {
    height: 3.88 * AutoMovieArchetypeUnits.INCH,
    diameter: 3.5 * AutoMovieArchetypeUnits.INCH,
    wall: 0.004,
    handleLoop: 0.052,
    handleOpening: 0.03,
    handleDiameter: 0.012,
  },
  cup: {
    height: 0.055,
    diameter: 0.09,
    floorDiameter: 0.06,
    mass: 0.18,
    wall: 0.003,
    handleLoop: 0.034,
    handleOpening: 0.026,
    handleDiameter: 0.009,
  },
  glass: { height: 0.12, diameter: 0.075, wall: 0.003 },
  wineGlass: {
    height: 0.155,
    diameter: 0.065,
    rimDiameter: 0.046,
    floorDiameter: 0.02,
    belly: 0.4,
    stemLength: 0.055,
    stemDiameter: 0.009,
    baseDiameter: 0.065,
    wall: 0.002,
  },
  beerBottle: {
    neckDiameter: 0.026,
    neckHeight: 0.06,
    belly: 0.75,
    wall: 0.0025,
  },
  waterBottle: {
    height: 0.22,
    diameter: 0.065,
    neckDiameter: 0.028,
    neckHeight: 0.03,
    belly: 0.75,
    wall: 0.0004,
  },
  wineBottle: {
    height: 0.3,
    diameter: 0.076,
    neckDiameter: 0.029,
    neckHeight: 0.075,
    belly: 0.85,
    wall: 0.004,
  },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeDrinkware.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeDrinkware.Dimension, number>>>
  >
>;
