import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

const measured = {
  required: true,
  minimum: 0,
  open: "minimum",
  maximum: null,
  unit: "m",
  source: "Measured 18 inch cone dimensions",
} as const;

/**
 * What a named street fixture fixes, by kind and model.
 *
 * @reference 2009 MUTCD, section 6F.64,
 *   https://mutcd.fhwa.dot.gov/htm/2009/part6/part6f.htm: the cone heights of 18
 *   and 28 in.
 * @reference Brimar, 28 in traffic cone, 7 lb,
 *   https://www.safetysign.com/docs/Brimar_Traffic%20Cone%2028in7lbs.pdf: the
 *   28 in cone's base, foot, tip and weight.
 * @reference Reliance Foundry, R-1007 bollard drawing,
 *   https://www.reliance-foundry.com/wp-content/uploads/r-1007-xx-bollard-product-drawing.pdf:
 *   each bollard's pipe diameter and weight.
 * @reference 2009 MUTCD, table 2B-1,
 *   https://mutcd.fhwa.dot.gov/htm/2009/part2/part2b.htm: the STOP sign's 30 and
 *   36 in.
 */
export const STREET_FIXTURE_MODELS = {
  trafficCone: {
    "cone 18 in": {
      figures: { height: 18 * AutoMovieArchetypeUnits.INCH },
      limits: {
        mass: { ...measured, unit: "kg", source: "Weighed 18 inch cone" },
        base: measured,
        foot: { ...measured, maximum: "base" },
        tip: { ...measured, maximum: "foot", open: "both" },
      },
    },
    "cone 28 in": {
      figures: {
        height: 28 * AutoMovieArchetypeUnits.INCH,
        base: 13.4 * AutoMovieArchetypeUnits.INCH,
        foot: 9.8 * AutoMovieArchetypeUnits.INCH,
        tip: 2.1 * AutoMovieArchetypeUnits.INCH,
        mass: 7 * AutoMovieArchetypeUnits.POUND,
      },
    },
  },
  bollard: {
    "R-1007-04": {
      figures: {
        diameter: 4.5 * AutoMovieArchetypeUnits.INCH,
        mass: 76 * AutoMovieArchetypeUnits.POUND,
      },
    },
    "R-1007-06": {
      figures: {
        diameter: 6.625 * AutoMovieArchetypeUnits.INCH,
        mass: 133 * AutoMovieArchetypeUnits.POUND,
      },
    },
    "R-1007-08": {
      figures: {
        diameter: 8.625 * AutoMovieArchetypeUnits.INCH,
        mass: 200 * AutoMovieArchetypeUnits.POUND,
      },
    },
    "R-1007-10": {
      figures: {
        diameter: 10.75 * AutoMovieArchetypeUnits.INCH,
        mass: 284 * AutoMovieArchetypeUnits.POUND,
      },
    },
  },
  signPost: {
    "STOP 30 in": { figures: { head: 30 * AutoMovieArchetypeUnits.INCH } },
    "STOP 36 in": { figures: { head: 36 * AutoMovieArchetypeUnits.INCH } },
  },
} satisfies Readonly<
  Partial<
    Record<
      AutoMovieArchetypeStreetFixture.Kind,
      Readonly<
        Record<
          string,
          IAutoMovieModelOption<AutoMovieArchetypeStreetFixture.Dimension>
        >
      >
    >
  >
>;
