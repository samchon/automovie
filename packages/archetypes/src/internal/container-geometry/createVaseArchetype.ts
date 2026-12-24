import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeVase } from "../../models/props/container/AutoMovieArchetypeVase";
import { VESSEL_BUILDS } from "./VESSEL_BUILDS";
import { VESSEL_COLORS } from "./VESSEL_COLORS";
import { declareVesselWell } from "./declareVesselWell";
import { drawVessel } from "./drawVessel";

/** An open glass vase grasped round its middle. */
export function createVaseArchetype(
  params: AutoMovieArchetypeVase.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVase.Affordance,
  AutoMovieArchetypeVase.Dimension
> {
  const well = declareVesselWell(VESSEL_COLORS.vase, {
    ...VESSEL_BUILDS.vase,
    ...params.build,
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "vase",
    name: "vase",
    draw: drawVessel("vase", params, seed),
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
            y: {
              operator: "*",
              left: { dimension: "height" },
              right: 0.5,
            },
          },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: { dimension: "diameter" },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "glass" },
  };
}
