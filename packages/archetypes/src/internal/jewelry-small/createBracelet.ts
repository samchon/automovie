import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeJewelrySmall } from "../../models/props/equipment/AutoMovieArchetypeJewelrySmall";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { wornSub } from "../worn-shared/wornSub";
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
  const { kind: _kind, location, id, ...fixed } = params;
  const diameter = wornSize("diameter");
  const wire = wornSize("wire");
  const tube = wornScale(0.5, wire);
  const radius = wornSub(wornScale(0.5, diameter), tube);
  return {
    type: "model",
    location,
    id: id ?? "bracelet",
    name: "bracelet",
    draw: {
      family: "jewelrySmall",
      units: JEWELRY_UNITS,
      seed,
      fixed,
      choices: { kind: { value: "bracelet", options: JEWELRY_LIMITS } },
      constraints: [
        {
          terms: { diameter: 1, wire: -3 },
          minimum: 0,
          reason: "A bangle has an opening inside its wire.",
        },
      ],
    },
    parts: [
      {
        id: "bangle",
        shape: { type: "torus", radius, tube, round: true },
        color: "#d4af37",
        surface: "steel",
      },
    ],
    connections: [
      { parent: { part: null, offset: { y: tube } }, child: { part: "bangle" } },
    ],
    sites: [
      {
        id: "wearWrist",
        kind: "circular-aperture",
        at: {
          part: null,
          offset: { y: tube },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        radius: wornSub(radius, tube),
      },
      {
        id: "pinchGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: tube, z: radius },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: wire,
      },
    ],
    physics: { mass: wornSize("mass"), material: "steel" },
  };
}
