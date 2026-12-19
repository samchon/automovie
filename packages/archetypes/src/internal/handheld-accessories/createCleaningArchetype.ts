import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCleaning } from "../../models/props/household/AutoMovieArchetypeCleaning";
import { CLEANING_BANDS } from "./CLEANING_BANDS";
import { CLEANING_UNITS } from "./CLEANING_UNITS";

/** A cloth folded flat, or a sponge, lying over the origin. */
export function createCleaningArchetype(
  params: AutoMovieArchetypeCleaning.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCleaning.Affordance,
  AutoMovieArchetypeCleaning.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeCleaning.Dimension,
    { kind: AutoMovieArchetypeCleaning.Kind }
  >({
    family: "cleaning",
    units: CLEANING_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          cloth: { bands: CLEANING_BANDS.cloth },
          sponge: { bands: CLEANING_BANDS.sponge },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  const { kind } = dimensions.value.choices;
  const { width, length, thickness, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeCleaning.Dimension, number>>;
  const cloth: boolean = kind === "cloth";
  return AutoMovieArchetype.compile({
    id: params.id,
    name: kind,
    dimensions: dimensions.value,
    parts: [
      {
        id: kind,
        shape: { type: "box", width, height: thickness, depth: length },
        color: cloth ? "#4f86c6" : "#f2d24b",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: kind, align: { y: "min" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: { part: kind },
        grip: cloth ? "precision" : "power",
        aperture: thickness,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: kind,
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
        width,
        depth: length,
      },
    ],
    physics: { mass, material: cloth ? "fabric" : "foam" },
  });
}
