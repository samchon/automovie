import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGroomingBrush } from "../../models/animals/equine/AutoMovieArchetypeGroomingBrush";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { touching } from "../contact-surfaces/touching";
import { GROOMING_BRUSH_MODELS } from "./GROOMING_BRUSH_MODELS";
import { GROOMING_BRUSH_SOURCE } from "./GROOMING_BRUSH_SOURCE";
import { GROOMING_BRUSH_UNITS } from "./GROOMING_BRUSH_UNITS";

/** Keep each maker's three measurements together when filtering by size. */
function row({
  length,
  width,
  bristle,
}: Readonly<Record<AutoMovieArchetypeGroomingBrush.Dimension, number>>) {
  return {
    bands: {
      length: AutoMovieArchetypeBand.metres(
        length,
        length,
        GROOMING_BRUSH_SOURCE,
      ),
      width: AutoMovieArchetypeBand.metres(width, width, GROOMING_BRUSH_SOURCE),
      bristle: AutoMovieArchetypeBand.metres(
        bristle,
        bristle,
        GROOMING_BRUSH_SOURCE,
      ),
    },
  };
}

/** What the author's own brush states of itself. */
const SPECIMEN = {
  length: authoredLimit("m", "The specimen has a length."),
  width: authoredLimit("m", "The specimen has a width."),
  bristle: authoredLimit("m", "The specimen has a bristle depth."),
} as const;

/** Lay the bristle tips on the ground and seat the back on their roots. */
export function createGroomingBrushArchetype(
  params: AutoMovieArchetypeGroomingBrush.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeGroomingBrush.Affordance> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const bristle = { dimension: "bristle" } as const;
  const backThickness = { dimension: "backThickness" } as const;
  const fixed: Partial<Record<string, number>> = {
    mass: params.mass,
    backThickness: params.backThickness,
  };
  if (params.length !== undefined) fixed.length = params.length;
  if (params.width !== undefined) fixed.width = params.width;
  if (params.bristle !== undefined) fixed.bristle = params.bristle;
  return {
    type: "model",
    id: params.id ?? "groomingBrush",
    location: params.location,
    name: "body brush",
    draw: {
      family: "groomingBrush",
      seed,
      units: { ...GROOMING_BRUSH_UNITS, mass: "kg", backThickness: "m" },
      fixed,
      limits: {
        mass: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          required: true,
          unit: "kg",
          source: "Weigh the complete brush.",
        },
        backThickness: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          required: true,
          unit: "m",
          source: "Measure the wooden back.",
        },
      },
      choices: {
        model: params.sizes === "specimen"
          ? { value: "specimen", options: { specimen: { limits: SPECIMEN } } }
          : {
              options: {
                covalliero: row(GROOMING_BRUSH_MODELS.covalliero),
                eziGroom: row(GROOMING_BRUSH_MODELS.eziGroom),
              },
            },
      },
    },
    parts: [
      {
        id: "bristles",
        color: "#c9b48a",
        shape: { type: "box", width, height: bristle, depth: length },
      },
      {
        id: "back",
        color: "#7a4a2a",
        shape: {
          type: "box",
          width,
          height: backThickness,
          depth: length,
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "bristles", align: { y: "min" } },
      },
      {
        parent: { part: "bristles", align: { y: "max" } },
        child: { part: "back", align: { y: "min" } },
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: { part: "back", align: { y: "max" } },
        grip: "power",
        aperture: backThickness,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "bristles",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
