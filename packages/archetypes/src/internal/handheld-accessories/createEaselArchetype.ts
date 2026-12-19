import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeEasel } from "../../models/props/equipment/AutoMovieArchetypeEasel";
import { combine } from "../model-laws/combine";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";
import { EASEL_SIZE } from "./EASEL_SIZE";

const WOOD: string = "#7a5a3a";

/**
 * An easel standing on the floor with a canvas upright on its ledge, the
 * canvas' face toward `-Z`. The two legs stand behind the canvas and rise 0.2
 * metres above it.
 */
export function createEaselArchetype(
  params: AutoMovieArchetypeEasel.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeEasel.Affordance,
  AutoMovieArchetypeEasel.Dimension
> {
  const { width, height, centre, mass } = EASEL_SIZE;
  const leg = {
    type: "box",
    width: 0.03,
    height: combine([1, centre], [0.5, height], [1, 0.2]),
    depth: 0.03,
  } as const;
  return readArchetypeOperation(
    AutoMovieArchetype.compile({
      id: params.id ?? "easel",
      name: "easel",
      dimensions: {
        family: "easel",
        values: { width, height, centre, mass },
        choices: {},
        bands: {},
        figures: {},
        units: { width: "m", height: "m", centre: "m", mass: "kg" },
      },
      parts: [
        { id: "leg-1", shape: leg, color: WOOD },
        { id: "leg1", shape: leg, color: WOOD },
        {
          id: "ledge",
          shape: {
            type: "box",
            width: combine([1, width], [1, 0.06]),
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
          parent: { part: null, offset: { x: combine([-0.5, width]), z: 0.05 } },
          child: { part: "leg-1", align: { y: "min" } },
        },
        {
          parent: { part: null, offset: { x: combine([0.5, width]), z: 0.05 } },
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
      physics: { mass, material: "wood" },
    }),
  );
}
