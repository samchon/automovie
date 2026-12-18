import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeSwimFin } from "../../models/props/equipment/AutoMovieArchetypeSwimFin";
import { SWIM_FIN_BANDS } from "./SWIM_FIN_BANDS";
import { SWIM_FIN_UNITS } from "./SWIM_FIN_UNITS";

/** One rubber swimming fin: a full foot pocket with the blade ahead of the toes. */
export function createSwimFinArchetype(
  params: AutoMovieArchetypeSwimFin.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSwimFin.Affordance,
  AutoMovieArchetypeSwimFin.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeSwimFin.Dimension>({
      family: "swimFin",
      units: SWIM_FIN_UNITS,
      seed,
      fixed: params,
      bands: SWIM_FIN_BANDS,
    });
  if (!dimensions.success) return dimensions;
  const { width, length, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeSwimFin.Dimension, number>
  >;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "swim fin",
    dimensions: dimensions.value,
    parts: [
      {
        id: "pocket",
        shape: { type: "box", width: 0.11, height: 0.08, depth: 0.28 },
        color: "#1f2a36",
      },
      {
        id: "blade",
        shape: { type: "box", width, height: 0.006, depth: length },
        color: "#2b7fd0",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: 0.12 } },
        child: { part: "pocket", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: 0.01, z: 0.26 } },
        child: { part: "blade", align: { z: "min" } },
      },
    ],
    sites: [
      {
        id: "blade",
        kind: "surface",
        at: { part: "blade", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          part: null,
          offset: { y: 0.07, z: 0.04 },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "rubber" },
  });
}
