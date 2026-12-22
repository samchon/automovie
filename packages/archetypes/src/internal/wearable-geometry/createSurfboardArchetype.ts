import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";
import { SURFBOARD_MODELS } from "./SURFBOARD_MODELS";
import { SURFBOARD_UNITS } from "./SURFBOARD_UNITS";

const PLACE = {
  minimum: 0, maximum: null, open: "minimum", unit: "m", required: true,
  source: "The rider's place on this board.",
} as const;

/**
 * A shortboard lying flat on the ground, its length along `Z` and its nose
 * toward `-Z`.
 */
export function createSurfboardArchetype(
  params: AutoMovieArchetypeSurfboard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSurfboard.Affordance,
  AutoMovieArchetypeSurfboard.Dimension
> {
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "surfboard",
    name: "surfboard",
    draw: {
      family: "surfboard",
      units: SURFBOARD_UNITS,
      seed,
      fixed: params,
      limits: {
        mass: {
          minimum: 0, maximum: null, open: "minimum", unit: "kg", required: true,
          source: "Weigh the finished item in kilograms.",
        },
        frontFoot: PLACE,
        rearFoot: PLACE,
        palmAhead: PLACE,
        palmSpacing: PLACE,
        proneBehind: PLACE,
      },
      constraints: [
        { terms: { length: 0.4, frontFoot: -1 }, minimum: 0, reason: "The front foot's patch lies on the deck." },
        { terms: { length: 0.4, rearFoot: -1 }, minimum: 0, reason: "The rear foot's patch lies on the deck." },
        { terms: { length: 5 / 12, palmAhead: -1 }, minimum: 0, reason: "The palms' patches end before the nose." },
        { terms: { width: 2 / 3, palmSpacing: -1 }, minimum: 0, reason: "The palms' patches lie inside the rails." },
        { terms: { width: -1 / 3, palmSpacing: 1 }, minimum: 0, reason: "The palms' patches lie side by side." },
        { terms: { length: 1 / 3, proneBehind: -1 }, minimum: 0, reason: "The trunk's patch lies on the deck." },
      ],
      choices: {
        model: {
          value: params.model,
          options: {
            "5'10": { figures: SURFBOARD_MODELS["5'10"] },
            "6'0": { figures: SURFBOARD_MODELS["6'0"] },
            "6'2": { figures: SURFBOARD_MODELS["6'2"] },
          },
        },
      },
    },
    parts: [
      {
        id: "board",
        shape: { type: "box", width, height: thickness, depth: length },
        color: "#f4f1e8",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "board", align: { y: "min" } } },
    ],
    sites: [
      ...(
        [
          { id: "deck", offset: {}, width, depth: length },
          {
            id: "prone",
            offset: { z: { dimension: "proneBehind" } },
            width,
            depth: { operator: "*", left: 1 / 3, right: length },
          },
          {
            id: "leftPalm",
            offset: {
              x: { operator: "*", left: -0.5, right: { dimension: "palmSpacing" } },
              z: { operator: "*", left: -1, right: { dimension: "palmAhead" } },
            },
            width: { operator: "*", left: 1 / 3, right: width },
            depth: { operator: "*", left: 1 / 6, right: length },
          },
          {
            id: "rightPalm",
            offset: {
              x: { operator: "*", left: 0.5, right: { dimension: "palmSpacing" } },
              z: { operator: "*", left: -1, right: { dimension: "palmAhead" } },
            },
            width: { operator: "*", left: 1 / 3, right: width },
            depth: { operator: "*", left: 1 / 6, right: length },
          },
          {
            id: "frontStance",
            offset: { z: { operator: "*", left: -1, right: { dimension: "frontFoot" } } },
            width,
            depth: { operator: "*", left: 1 / 5, right: length },
          },
          {
            id: "rearStance",
            offset: { z: { dimension: "rearFoot" } },
            width,
            depth: { operator: "*", left: 1 / 5, right: length },
          },
        ] as const
      ).map(
        ({ offset, ...patch }) =>
          ({
            ...patch,
            kind: "surface",
            at: { part: "board", align: { y: "max" }, offset },
          }) as const,
      ),
      {
        id: "rail",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "board",
          align: { x: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: thickness,
      },
      {
        id: "leftRail",
        kind: "ledge",
        at: {
          part: "board",
          align: { x: "max", y: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        length,
      },
      {
        id: "rightRail",
        kind: "ledge",
        at: {
          part: "board",
          align: { x: "min", y: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
