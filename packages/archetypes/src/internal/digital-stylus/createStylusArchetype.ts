import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStylus } from "../../models/props/instrument/AutoMovieArchetypeStylus";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { touching } from "../contact-surfaces/touching";
import { STYLUS_BANDS } from "./STYLUS_BANDS";
import { STYLUS_COLORS } from "./STYLUS_COLORS";
import { STYLUS_MODELS } from "./STYLUS_MODELS";
import { STYLUS_UNITS } from "./STYLUS_UNITS";

/** A tablet pen lying along `+Z`: eraser, barrel, tapered nose, side button. */
export function createStylusArchetype(
  params: AutoMovieArchetypeStylus.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStylus.Affordance,
  AutoMovieArchetypeStylus.Dimension
> {
  const { location, id, sizes, model, colors, ...fixed } = params;
  const paint = { ...STYLUS_COLORS, ...colors };
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const noseLength = { dimension: "noseLength" } as const;
  const eraserLength = { dimension: "eraserLength" } as const;
  const buttonSetback = { dimension: "buttonSetback" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  return {
    type: "model",
    location,
    id: id ?? "stylus",
    name: "stylus",
    draw: takeStatedSizes<AutoMovieArchetypeStylus.Dimension>({
      family: "stylus",
      units: STYLUS_UNITS,
      seed,
      fixed,
      bands: STYLUS_BANDS,
      // A pen's length, thickness and mass belong together, so a seed draws the
      // pen and not each of them.
      choices: {
        sizes: specimenChoice<AutoMovieArchetypeStylus.Dimension>(
          sizes,
          {},
          STYLUS_UNITS,
          undefined,
          {
            choices: { model: { value: model, options: STYLUS_MODELS } },
            fixes: ["length", "diameter", "mass"],
          },
        ),
      },
      limits: {
        noseLength: {
          required: true,
          unit: "m",
          minimum: 0,
          maximum: "length",
          open: "both",
          source: "The tapered nose is part of the whole length.",
        },
        eraserLength: {
          required: true,
          unit: "m",
          minimum: 0,
          maximum: "length",
          open: "both",
          source: "The eraser is part of the whole length.",
        },
        buttonLength: {
          required: true,
          unit: "m",
          minimum: 0,
          maximum: "length",
          open: "both",
          source: "The side button lies along the barrel.",
        },
        buttonWidth: {
          required: true,
          unit: "m",
          minimum: 0,
          maximum: "diameter",
          open: "both",
          source: "The side button is narrower than the barrel.",
        },
        buttonRise: {
          required: true,
          unit: "m",
          minimum: 0,
          maximum: "diameter",
          open: "both",
          source: "The side button stands proud of the barrel.",
        },
        buttonSetback: {
          required: true,
          unit: "m",
          minimum: 0,
          maximum: "length",
          open: "both",
          source: "The side button's middle lies behind the tip.",
        },
      },
      constraints: [
        {
          terms: { buttonRise: 1, buttonTravel: -1 },
          minimum: 0,
          reason: "A pressed side button does not sink below the barrel.",
        },
      ],
    }),
    // The side button lies on the barrel, between the nose and the eraser.
    relations: [
      { type: "apart", things: ["button"], from: ["nose", "eraser"] },
    ],
    parts: [
      {
        id: "eraser",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { z: eraserLength } },
        },
        color: paint.eraser,
      },
      {
        id: "nose",
        shape: { type: "cone", radius, height: noseLength },
        color: paint.nose,
      },
      {
        id: "barrel",
        shape: {
          type: "strut",
          radius,
          from: { part: "eraser", align: { y: "max" } },
          to: { part: "nose", align: { y: "max" } },
        },
        color: paint.barrel,
      },
      {
        id: "button",
        shape: {
          type: "box",
          width: { dimension: "buttonWidth" },
          height: {
            operator: "+",
            left: radius,
            right: { dimension: "buttonRise" },
          },
          depth: { dimension: "buttonLength" },
        },
        color: paint.button,
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { z: length },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        child: { part: "nose", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { z: { operator: "-", left: length, right: buttonSetback } },
        },
        child: { part: "button", align: { y: "min" } },
      },
    ],
    stands: true,
    joints: [
      {
        id: "sideButton",
        kind: "button",
        at: { part: "button", align: { y: "max" } },
        travel: { dimension: "buttonTravel" },
        carries: ["button"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "sideButtonPad",
        kind: "surface",
        at: { part: "button", align: { y: "max" } },
        width: { dimension: "buttonWidth" },
        depth: { dimension: "buttonLength" },
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "button", align: { y: "min", z: "max" } },
        to: { part: "nose", align: { y: "max" } },
        rides: null,
        grip: "precision",
        aperture: diameter,
      },
      {
        id: "tip",
        kind: "surface",
        direction: "along",
        at: {
          part: "nose",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "eraserEnd",
        kind: "surface",
        direction: "along",
        at: {
          part: "eraser",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "plastic",
      rests: "plastic",
    },
  };
}
