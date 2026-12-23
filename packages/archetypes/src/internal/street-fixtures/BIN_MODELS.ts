import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * Wheeled bins and dumpsters, each empty and with its own measures.
 *
 * For a wheeled bin, `width`, `depth` and `height` are its body's, `top` its
 * height with the lid, `overallDepth` its depth with the handle, `handle` the
 * handle's width and `wheel` its wheels' diameter. For a dumpster, `width` is its
 * length across the front, `depth` its depth at the lid and `baseDepth` at the base,
 * `height` its height at the front and `top` at the back.
 *
 * @reference SULO, 240 litre container,
 *   https://sulo.com.au/product/240-litre-container/: `240L`.
 * @reference SULO, 360 litre container,
 *   https://sulo.com.au/product/360-litre-container/: `360L`.
 * @reference Wastequip, Steel Front-Load Containers brochure,
 *   https://www.Wastequip.com/sites/default/files/2023-06/Steel_FEL_Containers_Brochure_032017_DIGITAL_0.pdf:
 *   the 2 and the 3 yd flat nestable container.
 */
export const BIN_MODELS: Readonly<
  Record<
    AutoMovieArchetypeBin.Kind,
    Readonly<
      Partial<
        Record<
          AutoMovieArchetypeBin.Model,
          Readonly<Partial<Record<AutoMovieArchetypeBin.Dimension, number>>>
        >
      >
    >
  >
> = {
  wheelieBin: {
    "240L": {
      width: 0.585,
      depth: 0.66,
      height: 0.99,
      top: 1.06,
      overallDepth: 0.73,
      handle: 0.4,
      wheel: 0.2,
      mass: 12.5,
    },
    "360L": {
      width: 0.68,
      depth: 0.77,
      height: 1.028,
      top: 1.1,
      overallDepth: 0.848,
      handle: 0.52,
      wheel: 0.25,
      mass: 17,
    },
  },
  dumpster: {
    "2yd": {
      width: (81 + 7 / 8) * AutoMovieArchetypeUnits.INCH,
      depth: (39 + 3 / 4) * AutoMovieArchetypeUnits.INCH,
      height: (40 + 15 / 16) * AutoMovieArchetypeUnits.INCH,
      top: (45 + 1 / 4) * AutoMovieArchetypeUnits.INCH,
      baseDepth: 34 * AutoMovieArchetypeUnits.INCH,
      mass: 505 * AutoMovieArchetypeUnits.POUND,
    },
    "3yd": {
      width: (82 + 7 / 16) * AutoMovieArchetypeUnits.INCH,
      depth: (46 + 3 / 4) * AutoMovieArchetypeUnits.INCH,
      height: (48 + 1 / 2) * AutoMovieArchetypeUnits.INCH,
      top: (52 + 11 / 16) * AutoMovieArchetypeUnits.INCH,
      baseDepth: 42 * AutoMovieArchetypeUnits.INCH,
      mass: 602 * AutoMovieArchetypeUnits.POUND,
    },
  },
};
