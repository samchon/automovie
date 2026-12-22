import type { HandToolDrawFigures } from "./HandToolDrawFigures";
import type { HandToolDrawKind } from "./HandToolDrawKind";
import type { IHandToolDrawKindModels } from "./IHandToolDrawKindModels";

/**
 * Table knives, each with its own measures and mass.
 *
 * @reference Scharferladen, Eichenlaub Altdeutsch table knife,
 *   https://www.scharferladen.de/en/eichenlaub-series-altdeutsch-table-knife-houndwood:
 *   the figures of `eichenlaub`.
 * @reference John Lewis, Robert Welch Malvern table knife,
 *   https://www.johnlewis.com/robert-welch-malvern-stainless-steel-table-knife-12cm/p707599:
 *   the figures of `robertWelch`.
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
