import type { IAutoMovieModelLimit, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBollard as Bollard } from "../../models/architecture/structure/AutoMovieArchetypeBollard";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { catalogued } from "../part-templates/mechanism/catalogued";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { STREET_COLORS } from "../street-fixtures/STREET_COLORS";
import { STREET_FIXTURE_BANDS } from "../street-fixtures/STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_MODELS } from "../street-fixtures/STREET_FIXTURE_MODELS";
import { STREET_FIXTURE_UNITS } from "../street-fixtures/STREET_FIXTURE_UNITS";
import { gripSite } from "./gripSite";

type Dimension = Bollard.Dimension;

const UNITS = {
  diameter: STREET_FIXTURE_UNITS.diameter,
  height: STREET_FIXTURE_UNITS.height,
  mass: STREET_FIXTURE_UNITS.mass,
} as const;

const LIMITS: Readonly<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
  diameter: authoredLimit("m", "The bollard pipe has a diameter."),
  height: authoredLimit("m", "The bollard stands above the ground."),
  mass: authoredLimit("kg", "Weigh the bollard in kilograms."),
};

/** Declare a ground-standing steel bollard as a reusable part. */
export function declareBollardPart(
  params: Bollard.IPartParams = {},
): IAutoMoviePartAssembly {
  const { model, source = "published", colors: chosen, ...stated } = params;
  const published =
    source === "specimen"
      ? {}
      : catalogued(STREET_FIXTURE_MODELS.bollard, model).figures;
  const color: string = chosen?.shaft ?? STREET_COLORS.bollard.shaft;
  return declareDrawnPart<Dimension>(
    {
      family: "bollard",
      units: UNITS,
      bands: STREET_FIXTURE_BANDS.bollard,
      limits: LIMITS,
    },
    sized<Dimension>(published, stated),
    ({ diameter, height, mass }) => {
      const radius = M.times(0.5, diameter);
      return declareStandingBodies({
        base: "body",
        bodies: {
          body: {
            solids: {
              shaft: {
                shape: roundRod(height, radius),
                material: "steel",
                color,
                weight: { type: "allocated" },
                drawing: dressOf(FIXTURE_DETAILS.bollard, "shaft"),
              },
            },
            sites: {
              post: gripSite(
                height,
                radius,
                [0, M.times(0.5, height), 0],
                facing("+z", "+y"),
              ),
              top: {
                at: [0, height, 0],
                surface: { type: "round", radius },
                width: diameter,
                depth: diameter,
                holds: { turnY: { type: "open" } },
              },
            },
          },
        },
        totalKg: mass,
      });
    },
  );
}
