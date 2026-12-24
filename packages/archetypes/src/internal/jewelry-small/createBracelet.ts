import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeJewelrySmall } from "../../models/props/equipment/AutoMovieArchetypeJewelrySmall";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { JEWELRY_COLORS } from "./JEWELRY_COLORS";
import { JEWELRY_LIMITS } from "./JEWELRY_LIMITS";
import { JEWELRY_UNITS } from "./JEWELRY_UNITS";

/** A round bangle lying flat round the vertical axis. */
export function createBracelet(
  params: AutoMovieArchetypeJewelrySmall.IBraceletParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJewelrySmall.Affordance,
  AutoMovieArchetypeJewelrySmall.Dimension
> {
  const painted = { ...JEWELRY_COLORS, ...params.colors };
  const wire = quantity("wire");
  const tube = scaled(0.5, wire);
  const radius = difference(scaled(0.5, quantity("diameter")), tube);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bracelet",
    name: "bracelet",
    draw: {
      family: "jewelrySmall",
      units: JEWELRY_UNITS,
      seed,
      fixed: params,
      choices: { kind: { value: "bracelet", options: JEWELRY_LIMITS } },
      constraints: [
        {
          terms: { diameter: 1, wire: -2 },
          minimum: 0,
          reason: "A bangle has an opening inside its wire.",
        },
      ],
    },
    parts: [
      {
        id: "bangle",
        shape: { type: "torus", radius, tube, round: true },
        color: painted.wire,
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: tube } },
        child: { part: "bangle" },
      },
    ],
    sites: touching([
      {
        id: "wristWear",
        at: {
          part: null,
          offset: { y: tube },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        radius: difference(radius, tube),
      },
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: tube, z: radius },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: wire,
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "steel",
      acoustic: "metal",
    },
  };
}
