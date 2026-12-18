import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelLaw } from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";
import { GLOVE_BANDS } from "./GLOVE_BANDS";
import { GLOVE_THICKNESS } from "./GLOVE_THICKNESS";
import { GLOVE_UNITS } from "./GLOVE_UNITS";

/**
 * A fielder's glove or a catcher's mitt lying on its back, the pocket up and the
 * wrist opening toward `-Z`.
 */
export function createGloveArchetype(
  params: AutoMovieArchetypeGlove.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeGlove.Affordance,
  AutoMovieArchetypeGlove.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeGlove.Dimension,
    { kind: AutoMovieArchetypeGlove.Kind }
  >({
    family: "glove",
    units: GLOVE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          fielder: { bands: GLOVE_BANDS.fielder },
          catcher: { bands: GLOVE_BANDS.catcher },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  const { kind } = dimensions.value.choices;
  const values = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeGlove.Dimension, number>
  >;
  const { width, length, mass } = values;
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeGlove.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  return AutoMovieArchetype.compile({
    id: params.id,
    name: kind === "fielder" ? "fielder's glove" : "catcher's mitt",
    dimensions: dimensions.value,
    parts: [
      {
        id: "glove",
        shape: {
          type: "box",
          width,
          height: GLOVE_THICKNESS[kind],
          depth: length,
        },
        color: "#8b4513",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "glove", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "hand",
        kind: "socket",
        at: {
          part: "glove",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
      {
        id: "pocket",
        kind: "surface",
        direction: "normal",
        at: { part: "glove", align: { y: "max" } },
        width: sum({ factor: 1 / 2, powers: { width: 1 } }),
        depth: sum({ factor: 1 / 3, powers: { length: 1 } }),
      },
    ],
    physics: { mass, material: "leather" },
  });
}
