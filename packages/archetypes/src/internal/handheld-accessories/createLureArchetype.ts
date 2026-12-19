import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeLure } from "../../models/props/equipment/AutoMovieArchetypeLure";
import { LURE_BANDS } from "./LURE_BANDS";
import { LURE_UNITS } from "./LURE_UNITS";

/**
 * A small fishing lure along `+Z`, centred on the origin: a body a quarter as
 * thick as it is long, which the line ties to at its nose.
 */
export function createLureArchetype(
  params: AutoMovieArchetypeLure.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLure.Affordance,
  AutoMovieArchetypeLure.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeLure.Dimension>({
      family: "lure",
      units: LURE_UNITS,
      seed,
      fixed: params,
      bands: LURE_BANDS,
    });
  if (!dimensions.success) return dimensions;
  const { length, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeLure.Dimension, number>
  >;
  const thickness: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.25, powers: { length: 1 } }] },
    { length },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "lure",
    dimensions: dimensions.value,
    parts: [
      {
        id: "body",
        shape: {
          type: "box",
          width: thickness,
          height: thickness,
          depth: length,
        },
        color: "#c0c4c8",
      },
    ],
    sites: [
      {
        id: "eye",
        kind: "socket",
        at: {
          part: "body",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
