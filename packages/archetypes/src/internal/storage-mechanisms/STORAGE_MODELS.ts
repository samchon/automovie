import type { IAutoMovieModelOption } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/**
 * What a named model fixes: a wardrobe's hinge, a chest's slide, a locker's body.
 *
 * The slides are the three that fit a chest 450 mm deep.
 *
 * @reference Blum, catalogue 2022, CLIP top hinges, p. 128,
 *   https://publications.blum.com/2022/catalogue/en/128/: the opening angles of
 *   95 and 110 degrees.
 * @reference Accuride, 3832E technical sheet,
 *   https://res.cloudinary.com/amerhart/image/upload/Documents/Product/3832E%20Technical%20Sheet.pdf:
 *   the travel of the 300, 350 and 400 mm slides.
 * @reference Lyon, standard steel lockers specification sheet,
 *   https://www.directools.com/documents/all/LYON_5042_Specification_Sheet.pdf:
 *   the widths and depths of the 72 in single tier.
 */
export const STORAGE_MODELS: Readonly<{
  [K in AutoMovieArchetypeStorage.Kind]: Readonly<
    Record<
      Exclude<AutoMovieArchetypeStorage.IKindModels[K], "specimen">,
      IAutoMovieModelOption<AutoMovieArchetypeStorage.Dimension>
    >
  >;
}> = {
  wardrobe: {
    "CLIP top 95": { figures: { swing: 95 } },
    "CLIP top 110": { figures: { swing: 110 } },
  },
  chest: {
    "3832-E12": { figures: { travel: 12 * INCH } },
    "3832-E14": { figures: { travel: 14 * INCH } },
    "3832-E16": { figures: { travel: 16 * INCH } },
  },
  filingCabinet: {},
  locker: {
    "12x12": { figures: { width: 12 * INCH, depth: 12 * INCH } },
    "12x15": { figures: { width: 12 * INCH, depth: 15 * INCH } },
    "12x18": { figures: { width: 12 * INCH, depth: 18 * INCH } },
    "15x18": { figures: { width: 15 * INCH, depth: 18 * INCH } },
    "18x18": { figures: { width: 18 * INCH, depth: 18 * INCH } },
    "18x21": { figures: { width: 18 * INCH, depth: 21 * INCH } },
  },
  bookcase: {},
};
