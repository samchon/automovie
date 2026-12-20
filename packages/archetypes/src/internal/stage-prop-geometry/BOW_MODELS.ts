import { AutoMovieGeometryGravity } from "@automovie/geometry";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";

/**
 * Each kind's models whole, the default first: the longbow approximations'
 * mass and draw at 30 in (Aston and Spencer, pp. 25-26, 29), the recurves'
 * bow lengths and the matching 25 in riser (Hoyt, pp. 5, 15) and the horse bows' length and mass (Bogentandler,
 * the makers' figures); a bow length is taken as nock to nock.
 */
export const BOW_MODELS: Readonly<{
  [K in AutoMovieArchetypeBow.Kind]: Readonly<
    Record<
      AutoMovieArchetypeBow.IKindModels[K],
      Readonly<Partial<Record<AutoMovieArchetypeBow.Dimension, number>>>
    >
  >;
}> = {
  longbow: {
    s1: {
      mass: 0.905,
      draw:
        108 * AutoMovieArchetypeUnits.POUND * AutoMovieGeometryGravity.STANDARD,
    },
    s2: {
      mass: 0.868,
      draw:
        101 * AutoMovieArchetypeUnits.POUND * AutoMovieGeometryGravity.STANDARD,
    },
    s3: {
      mass: 0.785,
      draw:
        141 * AutoMovieArchetypeUnits.POUND * AutoMovieGeometryGravity.STANDARD,
    },
  },
  recurve: {
    hoyt68: { riserLength: 25 * AutoMovieArchetypeUnits.INCH, length: 68 * AutoMovieArchetypeUnits.INCH },
    hoyt70: { riserLength: 25 * AutoMovieArchetypeUnits.INCH, length: 70 * AutoMovieArchetypeUnits.INCH },
  },
  horseBow: {
    warrior: { length: 53 * AutoMovieArchetypeUnits.INCH, mass: 0.33 },
    zenith: { length: 48 * AutoMovieArchetypeUnits.INCH, mass: 0.315 },
  },
  crossbow: {},
};
