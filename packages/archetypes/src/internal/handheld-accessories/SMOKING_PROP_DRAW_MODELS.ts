import type { ISmokingPropDrawKindModels } from "./ISmokingPropDrawKindModels";
import type { SmokingPropDrawFigures } from "./SmokingPropDrawFigures";
import type { SmokingPropDrawKind } from "./SmokingPropDrawKind";

/**
 * Lighters: `length` is the height and `diameter` the thickness.
 *
 * @reference BIC Graphic, J26 lighter,
 *   https://bicgraphic.com/gb/bic-j26-lighter-3460002320.html: 8.2 x 1.5 x 2.5
 *   cm and 24.667 g.
 * @reference BIC Graphic, J25 lighter,
 *   https://www.bicgraphic.com/fi/bic-j25-lighter-3460002360.html: 6.2 x 1.1 x
 *   2.2 cm and 13 g.
 */
export const SMOKING_PROP_DRAW_MODELS: Readonly<{
  [K in SmokingPropDrawKind]?: Readonly<
    Record<Exclude<ISmokingPropDrawKindModels[K], "specimen">, SmokingPropDrawFigures>
  >;
}> = {
  lighter: {
    J26: { length: 0.082, diameter: 0.015, width: 0.025, mass: 0.024667 },
    J25: { length: 0.062, diameter: 0.011, width: 0.022, mass: 0.013 },
  },
};
