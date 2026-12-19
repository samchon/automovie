import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeVase } from "../../models/props/container/AutoMovieArchetypeVase";
import { VESSEL_COLORS } from "./VESSEL_COLORS";
import { declareVesselWell } from "./declareVesselWell";
import { drawVessel } from "./drawVessel";

/** An open glass vase grasped round its middle. */
export function createVaseArchetype(
  params: AutoMovieArchetypeVase.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeVase.Affordance,
  AutoMovieArchetypeVase.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawVessel("vase", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { diameter, height, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeVase.Dimension, number>
  >;
  const well = declareVesselWell(diameter, height, VESSEL_COLORS.vase);
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "vase",
    dimensions: dimensions.value,
    parts: well.parts,
    connections: well.connections,
    sites: [
      ...well.sites,
      {
        id: "body",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: {
            y: AutoMovieCoreModelCompiler.derive(
              { terms: [{ factor: 0.5, powers: { height: 1 } }] },
              { height },
            ),
          },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: diameter,
      },
    ],
    physics: { mass, material: "glass" },
  });
}
