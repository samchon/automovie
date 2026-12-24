import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { TABLETOP_SOCIAL_PROPS_BANDS } from "./TABLETOP_SOCIAL_PROPS_BANDS";
import { TABLETOP_SOCIAL_PROPS_OPTIONS } from "./TABLETOP_SOCIAL_PROPS_OPTIONS";
import { TABLETOP_SOCIAL_PROPS_UNITS } from "./TABLETOP_SOCIAL_PROPS_UNITS";
import { declareMatch } from "./declareMatch";

/** One match out of its box, lying along `+Z` with its head toward `+Z`. */
export function createMatchStick(
  params: AutoMovieArchetypeTabletopSocialProps.IMatchStickParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTabletopSocialProps.Affordance,
  AutoMovieArchetypeTabletopSocialProps.Dimension
> {
  const { kind: _kind, location, id, ...fixed } = params;
  const stickLength = { dimension: "stickLength" } as const;
  const stickWidth = { dimension: "stickWidth" } as const;
  const headLength = { dimension: "headLength" } as const;
  const headDiameter = { dimension: "headDiameter" } as const;
  const match = declareMatch("stick", "head", {}, scaled(0.5, headDiameter));
  const free = difference(stickLength, headLength);
  return {
    type: "model",
    location,
    id: id ?? "matchStick",
    name: "match",
    draw: {
      family: "tabletopSocialProps",
      units: TABLETOP_SOCIAL_PROPS_UNITS,
      seed,
      fixed,
      bands: TABLETOP_SOCIAL_PROPS_BANDS.matchStick,
      choices: {
        kind: { value: "matchStick", options: TABLETOP_SOCIAL_PROPS_OPTIONS },
      },
      constraints: [
        {
          terms: { stickLength: 1, headLength: -2 },
          minimum: 0,
          reason: "The fingers hold more stick than there is head.",
        },
        {
          terms: { headDiameter: 1, stickWidth: -1 },
          minimum: 0,
          reason: "The head is dipped round the end of the stick.",
        },
      ],
    },
    parts: match.parts,
    connections: match.connections,
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "stick",
          align: { z: "min" },
          offset: { z: scaled(0.25, free) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: stickWidth,
        length: scaled(0.5, free),
      },
      {
        id: "head",
        kind: "surface",
        direction: "along",
        symmetry: "round",
        at: { part: "head", align: { y: "max" } },
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
