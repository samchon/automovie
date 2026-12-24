import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { FLOOR_HAZARD_UNITS } from "./FLOOR_HAZARD_UNITS";

/** A litre of fresh water weighs one kilogram, kilograms per cubic metre. */
const WATER_DENSITY: number = 1000;

const LOOKS = {
  puddle: { name: "puddle", color: "#5f7384" },
  wetFloorPatch: { name: "wet floor patch", color: "#a9bac6" },
} as const;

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
  const { kind, location, id, footprint, friction, ...fixed } = params;
  const thickness = { dimension: "thickness" } as const;
  return {
    type: "model",
    location,
    id: id ?? "floorHazard",
    name: LOOKS[kind].name,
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
        color: LOOKS[kind].color,
        opacity: 0.6,
        roughness: 0.05,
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
    sites: [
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
    ],
    physics: {
      density: WATER_DENSITY,
      material: "composite",
      acoustic: "soft",
    },
  };
}
