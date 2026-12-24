import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypePourVessel } from "../../models/props/container/AutoMovieArchetypePourVessel";

/**
 * The published size and empty mass of each vessel, metres and kilograms,
 * without its decoration.
 *
 * @reference BHS tabletop SMART stackable cup 0.19 L, 82 mm, 55 mm and 165 g,
 *   https://www.bhs-tabletop.com/en-en/product/smart-cup-stackable-000675511811000000/
 * @reference BHS tabletop SMART coffee cup 0.18 L, 90 mm, 55 mm and 180 g,
 *   https://www.bhs-tabletop.com/de-int/produkt/smart-obertasse-000675528511000000-sku-000675526811000000/
 * @reference La Poterie de Taizé Cruche 08, 170 mm, 110 mm and 680 g,
 *   https://www.lapoteriedetaize.com/en/products/wasserkrug-cruche-08-1-l
 * @reference Form & Refine Alcoa Pitcher, 210 mm, 110 mm and 900 g,
 *   https://formandrefine.com/product/alcoa-pitcher-1l/
 */
export const POUR_VESSEL_MODELS: Readonly<{
  [K in AutoMovieArchetypePourVessel.Kind]: Readonly<
    Record<
      AutoMovieArchetypePourVessel.IKindModels[K],
      IAutoMovieModelOption<AutoMovieArchetypePourVessel.Dimension> & {
        fixed: Readonly<Record<AutoMovieArchetypePourVessel.Dimension, number>>;
      }
    >
  >;
}> = {
  cup: {
    smartStackable: { fixed: { height: 0.055, diameter: 0.082, mass: 0.165 } },
    smartCoffee: { fixed: { height: 0.055, diameter: 0.09, mass: 0.18 } },
  },
  pitcher: {
    taizeCruche: { fixed: { height: 0.17, diameter: 0.11, mass: 0.68 } },
    alcoa: { fixed: { height: 0.21, diameter: 0.11, mass: 0.9 } },
  },
};
