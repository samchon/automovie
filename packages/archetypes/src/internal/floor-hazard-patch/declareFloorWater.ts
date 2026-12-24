import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { touching } from "../contact-surfaces/touching";
import { FLOOR_HAZARD_UNITS } from "./FLOOR_HAZARD_UNITS";
import { FLOOR_WATER_LOOKS } from "./FLOOR_WATER_LOOKS";

/** A litre of fresh water weighs one kilogram, kilograms per cubic metre. */
const WATER_DENSITY: number = 1000;

const NAMES = { puddle: "puddle", wetFloorPatch: "wet floor patch" } as const;

/**
 * A level sheet of water on the floor inside the stated outline.
 *
 * @todo The sheet is solid and its friction one coefficient. The compiler has no
 *   liquid film that a sole presses out and slides on at speed; one replaces both.
 */
export function declareFloorWater(
  params: AutoMovieArchetypeFloorHazardPatch.IWaterParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFloorHazardPatch.Affordance,
  AutoMovieArchetypeFloorHazardPatch.Dimension
> {
  const { kind, location, id, footprint, friction, look, ...fixed } = params;
  const thickness = { dimension: "thickness" } as const;
  return {
    type: "model",
    location,
    id: id ?? "floorHazard",
    name: NAMES[kind],
    draw: {
      family: "floorHazardPatch",
      units: FLOOR_HAZARD_UNITS,
      seed,
      fixed,
      limits: authoredLimits(FLOOR_HAZARD_UNITS, {
        thickness: "The water stands on the floor.",
      }),
    },
    parts: [
      {
        id: "water",
        ...FLOOR_WATER_LOOKS[kind],
        ...look,
        friction,
        shape: {
          type: "extrusion",
          // Turned flat below, so an outline point's `y` is the floor's `-z`.
          outer: footprint.map(({ x, z }) => ({ x, y: -z })),
          depth: thickness,
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: {
          part: "water",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    sites: touching([
      {
        id: "perimeter",
        kind: "surface",
        at: { part: null, offset: { y: thickness } },
        outline: footprint.map(({ x, z }) => ({ x, y: 0, z })),
      },
      {
        id: "center",
        kind: "surface",
        at: {
          part: "water",
          align: { x: "centroid", y: "centroid", z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ]),
    physics: {
      density: WATER_DENSITY,
      material: "composite",
      acoustic: "soft",
    },
  };
}
