import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";
import { VESSEL_COLORS } from "./VESSEL_COLORS";
import { VESSEL_WALL } from "./VESSEL_WALL";
import { declareVesselWell } from "./declareVesselWell";
import { drawVessel } from "./drawVessel";

/**
 * A ceramic bowl held from beneath in two hands, or a glass ashtray pinched from
 * below.
 */
export function createDishArchetype(
  kind: "bowl" | "ashtray",
  params: Omit<AutoMovieArchetypeVessel.IParams, "kind"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  "rim" | "inside" | "body",
  AutoMovieArchetypeVessel.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawVessel(kind, params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { diameter, height, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeVessel.Dimension, number>
  >;
  const well = declareVesselWell(diameter, height, VESSEL_COLORS[kind]);
  return AutoMovieArchetype.compile({
    id: params.id,
    name: kind,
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
          part: "floor",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: kind === "bowl" ? "two-hand" : "precision",
        aperture: VESSEL_WALL,
      },
    ],
    physics: { mass, material: kind === "bowl" ? "ceramic" : "glass" },
  });
}
