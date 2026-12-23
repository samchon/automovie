import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";
import { SURFBOARD_MODELS } from "./SURFBOARD_MODELS";
import { SURFBOARD_UNITS } from "./SURFBOARD_UNITS";

const PLACE = {
  minimum: 0, maximum: null, open: "minimum", unit: "m",
  source: "An authored distance on the deck from the board's middle.",
} as const;

/** Length of the trunk's, a palm's and a foot's patch as a share of the board's. */
const PRONE: number = 1 / 3;
const PALM: number = 1 / 6;
const STANCE: number = 1 / 5;

/** Width of a palm's patch as a share of the board's. */
const PALM_WIDTH: number = 1 / 3;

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
  const stated = (dimension: AutoMovieArchetypeSurfboard.Place): boolean =>
    params[dimension] !== undefined;
  // The palms stand by both of their distances or not at all.
  const palms: boolean = stated("palmAhead") || stated("palmSpacing");
  const palmPlace = palms ? ({ ...PLACE, required: true } as const) : PLACE;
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
        palmAhead: palmPlace,
        palmSpacing: palmPlace,
        proneBehind: PLACE,
      },
      // @todo The compiler has no check that a site's extent lies wholly on the
      // face that carries it, nor that two sites on one face keep apart. Once
      // it has, these six sums over the patches' shares go.
      constraints: [
        { terms: { length: (1 - STANCE) / 2, frontFoot: -1 }, minimum: 0, reason: "The front foot's patch lies on the deck." },
        { terms: { length: (1 - STANCE) / 2, rearFoot: -1 }, minimum: 0, reason: "The rear foot's patch lies on the deck." },
        { terms: { length: (1 - PALM) / 2, palmAhead: -1 }, minimum: 0, reason: "The palms' patches end before the nose." },
        { terms: { width: 1 - PALM_WIDTH, palmSpacing: -1 }, minimum: 0, reason: "The palms' patches lie inside the rails." },
        { terms: { width: -PALM_WIDTH, palmSpacing: 1 }, minimum: 0, reason: "The palms' patches lie side by side." },
        { terms: { length: (1 - PRONE) / 2, proneBehind: -1 }, minimum: 0, reason: "The trunk's patch lies on the deck." },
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
          ...(stated("proneBehind")
            ? ([
                {
                  id: "prone",
                  offset: { z: { dimension: "proneBehind" } },
                  width,
                  depth: { operator: "*", left: PRONE, right: length },
                },
              ] as const)
            : []),
          ...(palms
            ? ([
                {
                  id: "leftPalm",
                  offset: {
                    x: { operator: "*", left: -0.5, right: { dimension: "palmSpacing" } },
                    z: { operator: "*", left: -1, right: { dimension: "palmAhead" } },
                  },
                  width: { operator: "*", left: PALM_WIDTH, right: width },
                  depth: { operator: "*", left: PALM, right: length },
                },
                {
                  id: "rightPalm",
                  offset: {
                    x: { operator: "*", left: 0.5, right: { dimension: "palmSpacing" } },
                    z: { operator: "*", left: -1, right: { dimension: "palmAhead" } },
                  },
                  width: { operator: "*", left: PALM_WIDTH, right: width },
                  depth: { operator: "*", left: PALM, right: length },
                },
              ] as const)
            : []),
          ...(stated("frontFoot")
            ? ([
                {
                  id: "frontStance",
                  offset: { z: { operator: "*", left: -1, right: { dimension: "frontFoot" } } },
                  width,
                  depth: { operator: "*", left: STANCE, right: length },
                },
              ] as const)
            : []),
          ...(stated("rearFoot")
            ? ([
                {
                  id: "rearStance",
                  offset: { z: { dimension: "rearFoot" } },
                  width,
                  depth: { operator: "*", left: STANCE, right: length },
                },
              ] as const)
            : []),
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
        // The nose points to `-Z`, so the surfer's left is `-X`.
        id: "leftRail",
        kind: "ledge",
        at: {
          part: "board",
          align: { x: "min", y: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        length,
      },
      {
        id: "rightRail",
        kind: "ledge",
        at: {
          part: "board",
          align: { x: "max", y: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
