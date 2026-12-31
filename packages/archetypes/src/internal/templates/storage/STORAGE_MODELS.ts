import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeStorage } from "../../../templates/furniture/AutoMovieArchetypeStorage";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/**
 * What a named model fixes: a wardrobe's hinge, a chest's slide, a locker's body.
 * A kind that is not here has no catalogue.
 *
 * The slides are the three that fit a chest 450 mm deep.
 *
 * @reference [Blum, catalogue 2022, CLIP top hinges, p. 128](https://publications.blum.com/2022/catalogue/en/128/):
 *   the opening angles of 95 and 110 degrees.
 * @reference [Accuride, 3832E technical sheet](https://res.cloudinary.com/amerhart/image/upload/Documents/Product/3832E%20Technical%20Sheet.pdf):
 *   the travel of the 300, 350 and 400 mm slides.
 * @reference [Lyon, standard steel lockers specification sheet](https://www.directools.com/documents/all/LYON_5042_Specification_Sheet.pdf):
 *   the widths and depths of the 72 in single tier.
 */
export const STORAGE_MODELS = {
  wardrobe: {
    "CLIP top 95": { swing: 95 },
    "CLIP top 110": { swing: 110 },
  },
  chest: {
    "3832-E12": { travel: 12 * INCH },
    "3832-E14": { travel: 14 * INCH },
    "3832-E16": { travel: 16 * INCH },
  },
  locker: {
    "12x12": { width: 12 * INCH, depth: 12 * INCH },
    "12x15": { width: 12 * INCH, depth: 15 * INCH },
    "12x18": { width: 12 * INCH, depth: 18 * INCH },
    "15x18": { width: 15 * INCH, depth: 18 * INCH },
    "18x18": { width: 18 * INCH, depth: 18 * INCH },
    "18x21": { width: 18 * INCH, depth: 21 * INCH },
  },
} satisfies Readonly<
  Partial<
    Record<
      AutoMovieArchetypeStorage.Kind,
      Readonly<
        Record<
          string,
          Readonly<
            Partial<Record<AutoMovieArchetypeStorage.Dimension, number>>
          >
        >
      >
    >
  >
>;
