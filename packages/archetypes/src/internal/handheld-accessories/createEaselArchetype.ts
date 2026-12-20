import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeEasel } from "../../models/props/equipment/AutoMovieArchetypeEasel";

const WOOD: string = "#7a5a3a";

/**
 * An easel standing on the floor with a canvas upright on its ledge, the
 * canvas' face toward `-Z`. The two legs stand behind the canvas and rise 0.2
 * metres above it.
 */
export function createEaselArchetype(
  params: AutoMovieArchetypeEasel.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeEasel.Affordance,
  AutoMovieArchetypeEasel.Dimension
> {
  const { width, height, centre, mass } = params;
  const leg = {
    type: "box",
    width: 0.03,
    height: centre + 0.5 * height + 0.2,
    depth: 0.03,
  } as const;
  return {
    type: "model", location: params.location,
    id: params.id ?? "easel",
    name: "easel",
    draw: {
      family: "easel",
      fixed: { width, height, centre, mass },
      constraints: [
        { terms: { centre: 1, height: -0.5 }, minimum: 0.03, reason: "The ledge lies above floor level." },
      ],
      limits: {
        width: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured width of this specimen." },
        height: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured height of this specimen." },
        centre: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured centre of this specimen." },
        mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Measured mass of this specimen." },
      },
      units: { width: "m", height: "m", centre: "m", mass: "kg" },
    },
    parts: [
      { id: "leg-1", shape: leg, color: WOOD },
      { id: "leg1", shape: leg, color: WOOD },
      {
        id: "ledge",
        shape: {
          type: "box",
          width: width + 0.06,
          height: 0.03,
          depth: 0.06,
        },
        color: WOOD,
      },
      {
        id: "canvas",
        shape: { type: "box", width, height, depth: 0.02 },
        color: "#f3efe6",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { x: -0.5 * width, z: 0.045 } },
        child: { part: "leg-1", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { x: 0.5 * width, z: 0.045 } },
        child: { part: "leg1", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: centre } },
        child: { part: "canvas" },
      },
      {
        parent: { part: "canvas", align: { y: "min" } },
        child: { part: "ledge", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "canvas",
        kind: "surface",
        at: {
          part: "canvas",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        width,
        depth: height,
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
