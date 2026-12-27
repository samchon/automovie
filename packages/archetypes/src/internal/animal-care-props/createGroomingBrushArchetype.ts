import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGroomingBrush } from "../../models/animals/equid/AutoMovieArchetypeGroomingBrush";
import { modelChoice } from "../authored-measures/modelChoice";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { TACK_DRESSES } from "../tack/TACK_DRESSES";
import { GROOMING_BRUSH_COLORS } from "./GROOMING_BRUSH_COLORS";
import { GROOMING_BRUSH_MODELS } from "./GROOMING_BRUSH_MODELS";
import { GROOMING_BRUSH_UNITS } from "./GROOMING_BRUSH_UNITS";

/** Lay the bristle tips on the ground and seat the back on their roots. */
export function createGroomingBrushArchetype(
  params: AutoMovieArchetypeGroomingBrush.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeGroomingBrush.Affordance> {
  const colors = { ...GROOMING_BRUSH_COLORS, ...params.colors };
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
  return dressModel<AutoMovieArchetypeGroomingBrush.Affordance, string>(
    {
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
          model: modelChoice<AutoMovieArchetypeGroomingBrush.Dimension>(
            params.model,
            GROOMING_BRUSH_MODELS,
            GROOMING_BRUSH_UNITS,
            {
              length: "The specimen has a length.",
              width: "The specimen has a width.",
              bristle: "The specimen has a bristle depth.",
            },
          ),
        },
      },
      parts: [
        {
          id: "bristles",
          color: colors.bristles,
          shape: { type: "box", width, height: bristle, depth: length },
        },
        {
          id: "back",
          color: colors.back,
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
          symmetry: "none",
          at: { part: "back", align: { y: "max" } },
          aperture: backThickness,
        },
        {
          id: "face",
          at: {
            part: "bristles",
            align: { y: "min" },
            facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
        },
      ]),
      physics: { mass: { dimension: "mass" }, material: "wood" },
    },
    params.detail,
    TACK_DRESSES.groomingBrush,
  );
}
