import type { AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCrosstie } from "../../models/architecture/structure/AutoMovieArchetypeCrosstie";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import { TIE_SIZES } from "../mounted-fixtures/TIE_SIZES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import { edgeSite } from "./edgeSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeCrosstie.Dimension;

const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  height: "m",
  width: "m",
  length: "m",
  mass: "kg",
};

/** Declare a timber railway crosstie as a reusable part. */
export function declareCrosstiePart(
  params: AutoMovieArchetypeCrosstie.IPartParams = {},
): IAutoMoviePartAssembly {
  const { section, tieLength, colors: chosen, ...stated } = params;
  const color: string = chosen?.tie ?? FIXTURE_COLORS.crosstie.tie;
  const defaults: Readonly<Partial<Record<Dimension, number>>> = {
    ...AutoMovieArchetypeCrosstie.REFERENCE,
    ...TIE_SIZES.section[section ?? "7x9in"],
    ...TIE_SIZES.length[tieLength ?? "8ft6in"],
  };
  return declareDrawnPart<Dimension>(
    {
      family: "crosstie",
      units: UNITS,
      limits: {
        height: authoredLimit("m", "Measure the crosstie depth in metres."),
        width: authoredLimit("m", "Measure the crosstie face in metres."),
        length: authoredLimit("m", "Measure the crosstie length in metres."),
        mass: authoredLimit("kg", "Weigh the crosstie in kilograms."),
      },
    },
    sized<Dimension>(defaults, stated),
    ({ height, width, length, mass }) =>
      declareStandingBodies({
        base: "body",
        bodies: {
          body: {
            solids: {
              crosstie: {
                shape: { type: "box", width: length, height, depth: width },
                at: [0, MEASURE.times(0.5, height), MEASURE.times(0.5, width)],
                material: "wood",
                color,
                weight: { type: "allocated" },
                drawing: dressOf(FITTING_DETAILS.crosstie, "crosstie"),
              },
            },
            sites: {
              top: padSite([length, width], [0, height, MEASURE.times(0.5, width)], facing("+y")),
              edge: edgeSite(length, [0, height, width], facing("+y", "+x")),
            },
          },
        },
        totalKg: mass,
      }),
  );
}
