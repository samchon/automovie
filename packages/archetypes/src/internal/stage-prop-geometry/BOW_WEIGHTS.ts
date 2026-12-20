import { AutoMovieGeometryGravity } from "@automovie/geometry";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";

/**
 * A horse bow's draw weights as forces at 31 in, both makers' pages: "15 to
 * 60 lbs in 5 lb steps"; a longbow's draw is its model's.
 */
export const BOW_WEIGHTS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeBow.Kind,
      Readonly<
        Record<
          AutoMovieArchetypeBow.Weight,
          Readonly<Partial<Record<AutoMovieArchetypeBow.Dimension, number>>>
        >
      >
    >
  >
> = {
  horseBow: {
    lb15: {
      draw:
        15 * AutoMovieArchetypeUnits.POUND * AutoMovieGeometryGravity.STANDARD,
    },
    lb20: {
      draw:
        20 * AutoMovieArchetypeUnits.POUND * AutoMovieGeometryGravity.STANDARD,
    },
    lb25: {
      draw:
        25 * AutoMovieArchetypeUnits.POUND * AutoMovieGeometryGravity.STANDARD,
    },
    lb30: {
      draw:
        30 * AutoMovieArchetypeUnits.POUND * AutoMovieGeometryGravity.STANDARD,
    },
    lb35: {
      draw:
        35 * AutoMovieArchetypeUnits.POUND * AutoMovieGeometryGravity.STANDARD,
    },
    lb40: {
      draw:
        40 * AutoMovieArchetypeUnits.POUND * AutoMovieGeometryGravity.STANDARD,
    },
    lb45: {
      draw:
        45 * AutoMovieArchetypeUnits.POUND * AutoMovieGeometryGravity.STANDARD,
    },
    lb50: {
      draw:
        50 * AutoMovieArchetypeUnits.POUND * AutoMovieGeometryGravity.STANDARD,
    },
    lb55: {
      draw:
        55 * AutoMovieArchetypeUnits.POUND * AutoMovieGeometryGravity.STANDARD,
    },
    lb60: {
      draw:
        60 * AutoMovieArchetypeUnits.POUND * AutoMovieGeometryGravity.STANDARD,
    },
  },
};
