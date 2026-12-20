import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * The figures each read model fixes, by kind and model, the default first: a
 * cone's height by its MUTCD class, 18 or 28 in (2009 MUTCD Section 6F.64,
 * https://mutcd.fhwa.dot.gov/htm/2009/part6/part6f.htm); a bollard's pipe and
 * mass by its Reliance R-1007 number, 4.50, 6.625, 8.625 and 10.750 in weighing
 * 76, 133, 200 and 284 lb
 * (https://www.reliance-foundry.com/wp-content/uploads/r-1007-xx-bollard-product-drawing.pdf);
 * a STOP sign's side by its MUTCD road class, 30 or 36 in (2009 MUTCD Table
 * 2B-1, https://mutcd.fhwa.dot.gov/htm/2009/part2/part2b.htm).
 */
const measured = {
  required: true, minimum: 0, open: "minimum", maximum: null,
  unit: "m", source: "Measured 18 inch cone dimensions",
} as const;

export const STREET_FIXTURE_MODELS: typeof AutoMovieArchetypeStreetFixture.MODELS =
  {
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
      // Brimar 28 in, 7 lb. https://www.safetysign.com/docs/Brimar_Traffic%20Cone%2028in7lbs.pdf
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
  };
