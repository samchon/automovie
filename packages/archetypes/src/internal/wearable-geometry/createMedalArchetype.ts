import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeMedal } from "../../props/equipment/AutoMovieArchetypeMedal";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { MEDAL_BANDS } from "./MEDAL_BANDS";
import { MEDAL_UNITS } from "./MEDAL_UNITS";

/** A round medal hanging from a ribbon whose top is the origin. */
export function createMedalArchetype(
  params: AutoMovieArchetypeMedal.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeMedal.Affordance,
  AutoMovieArchetypeMedal.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeMedal.Dimension>({
      family: "medal",
      units: MEDAL_UNITS,
      seed,
      fixed: params,
      bands: MEDAL_BANDS,
    });
  if (!dimensions.success) return dimensions;
  const { diameter, ribbon, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeMedal.Dimension, number>
  >;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "medal",
    dimensions: dimensions.value,
    parts: [
      {
        id: "ribbon",
        shape: { type: "box", width: 0.035, height: ribbon, depth: 0.002 },
        color: "#1f4fa3",
      },
      {
        id: "disc",
        shape: {
          type: "strut",
          radius: sumArchetypeTerms([0.5, diameter]),
          from: {
            part: "ribbon",
            align: { y: "min" },
            offset: { y: sumArchetypeTerms([-0.5, diameter]), z: -0.004 },
          },
          to: {
            part: "ribbon",
            align: { y: "min" },
            offset: { y: sumArchetypeTerms([-0.5, diameter]), z: 0.004 },
          },
        },
        color: "#c9a227",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "ribbon", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "hold",
        kind: "handle",
        at: {
          part: "ribbon",
          align: { y: "min" },
          offset: { y: 0.02 },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "lateral",
        aperture: 0.002,
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "disc",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "steel" },
  });
}
