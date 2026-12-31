import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeExerciseMat } from "../../../../templates/gym/AutoMovieArchetypeExerciseMat";

const { INCH, POUND } = AutoMovieArchetypeUnits;

const YOGA = { width: 0.66, thickness: 0.006 } as const;
const GYM = { thickness: 0.5 * INCH, mass: 2.2 * POUND } as const;

/**
 * Each mat that was read, whole, by kind.
 *
 * @reference [Manduka PRO Yoga Mat](https://www.manduka.com/products/manduka-pro-yoga-mat):
 *   6 mm thick, 71 and 85 in long, 26 in (66 cm) wide.
 * @reference [Manduka EU PRO Series Help Center](https://eu.manduka.com/blogs/faq/help-center-pro-series-yoga-mats-manduka-eu):
 *   7.5 lb (3.4 kg) at 71 in and 4.3 kg at 85 in.
 * @reference [Amazon Basics Extra Thick Exercise Mat](https://www.desertcart.com.sa/products/47384932-amazon-basics-1-2-inch-extra-thick-exercise-yoga-mat):
 *   74 x 24 x 0.5 in and 2.2 lb, and its black variant 73.2 x 24.3 x 0.5 in.
 */
export const EXERCISE_MAT_SIZES = {
  gym: {
    "74in": { ...GYM, length: 74 * INCH, width: 24 * INCH },
    "73.2in": { ...GYM, length: 73.2 * INCH, width: 24.3 * INCH },
  },
  yoga: {
    "71in": { ...YOGA, length: 71 * INCH, mass: 3.4 },
    "85in": { ...YOGA, length: 85 * INCH, mass: 4.3 },
  },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeExerciseMat.Kind,
    Readonly<
      Record<
        string,
        Readonly<
          Record<
            Exclude<AutoMovieArchetypeExerciseMat.Dimension, "roll" | "core">,
            number
          >
        >
      >
    >
  >
>;
