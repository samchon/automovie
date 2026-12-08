import type { HandToolDrawFigures } from "./HandToolDrawFigures";
import type { HandToolDrawKind } from "./HandToolDrawKind";
import type { IHandToolDrawKindModels } from "./IHandToolDrawKindModels";

/**
 * Whole table-knife records. The first row provides the seedless Eichenlaub
 * option. Both record dimensions with each knife's own mass.
 *
 * @see https://www.scharferladen.de/en/eichenlaub-series-altdeutsch-table-knife-houndwood
 * @see https://www.johnlewis.com/robert-welch-malvern-stainless-steel-table-knife-12cm/p707599
 */
export const HAND_TOOL_DRAW_MODELS: Readonly<{
  [K in HandToolDrawKind]?: Readonly<Record<IHandToolDrawKindModels[K], HandToolDrawFigures>>;
}> = {
  knife: {
    eichenlaub: {
      length: 0.225,
      blade: 0.125,
      bladeWidth: 0.017,
      mass: 0.06,
    },
    robertWelch: {
      length: 0.246,
      blade: 0.12,
      bladeWidth: 0.021,
      mass: 0.13,
    },
  },
};
