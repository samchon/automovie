import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { INCH } from "./INCH";
import { POUND } from "./POUND";
import { PRAM_WHEEL } from "./PRAM_WHEEL";
import type { PramDrawnDimension } from "./PramDrawnDimension";

const PRAM_BUGABOO_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Modern Nursery, Bugaboo Fox 5",
      address: "https://www.modernnursery.com/collections/all/products/bugaboo-fox-5-stroller",
    },
    {
      type: "web",
      title: "Bugaboo, refurbished Fox 5 base",
      address: "https://www.bugaboo.com/fr-en/refurbished/refurbished-parts/refurbished-bugaboo-fox-5-base-graphitegrey-melange-PP100052022.html",
    },
    {
      type: "web",
      title: "Snuggle Bugz, Bugaboo Fox 5 review",
      address: "https://snugglebugz.ca/learning_centre/bugaboo-fox-5-stroller-review",
    },
  ],
  reads: "36.6 x 23.6 x 41.3 in open, 22.9 to 27.8 lb by configuration, 8.5 in front and 12 in rear wheels",
};

export const PRAM_BANDS: Readonly<Record<PramDrawnDimension, IAutoMovieModelBand | IAutoMovieModelValue>> = {
  length: AutoMovieArchetypeDraw.value("m", 36.6 * INCH, PRAM_BUGABOO_SOURCE),
  width: AutoMovieArchetypeDraw.value("m", 23.6 * INCH, PRAM_BUGABOO_SOURCE),
  handleHeight: AutoMovieArchetypeDraw.value("m", 41.3 * INCH, {
    ...PRAM_BUGABOO_SOURCE,
    reads: "36.6 x 23.6 x 41.3 in open, 22.9 to 27.8 lb by configuration, 8.5 in front and 12 in rear wheels; its height open, the push bar's",
  }),
  frontWheelDiameter: AutoMovieArchetypeDraw.value("m", 2 * PRAM_WHEEL.front, PRAM_BUGABOO_SOURCE),
  rearWheelDiameter: AutoMovieArchetypeDraw.value("m", 2 * PRAM_WHEEL.rear, PRAM_BUGABOO_SOURCE),
  mass: AutoMovieArchetypeDraw.band("kg", 22.9 * POUND, 27.8 * POUND, PRAM_BUGABOO_SOURCE),
};
