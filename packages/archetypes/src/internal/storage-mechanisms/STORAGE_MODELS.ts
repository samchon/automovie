import type { IAutoMovieModelOption } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/**
 * The read models a storage kind is built as, each whole: a wardrobe's Blum
 * CLIP top hinge by its "95 and 110 degree opening angles"
 * (https://publications.blum.com/2022/catalogue/en/128/); a chest drawer's
 * Accuride 3832E slide by its technical sheet
 * (https://res.cloudinary.com/amerhart/image/upload/Documents/Product/3832E
 * Technical Sheet.pdf), the 300, 350 and 400 mm slides that fit a 450 mm deep
 * chest travelling 12, 14 and 16 in (305, 356 and 406 mm); a locker's Lyon 72
 * in single tier by its specification sheet's widths by depths, 12 x 12, 12 x
 * 15, 12 x 18, 15 x 18, 18 x 18 and 18 x 21 in.
 */
export const STORAGE_MODELS: Readonly<{
  [K in AutoMovieArchetypeStorage.Kind]: Readonly<
    Record<
      AutoMovieArchetypeStorage.IKindModels[K],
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
