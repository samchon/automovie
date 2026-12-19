import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeComb } from "../../models/props/household/AutoMovieArchetypeComb";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import type { IGroomingPropDrawParams } from "./IGroomingPropDrawParams";
import { drawCareItem } from "./drawCareItem";

/** A pocket comb with its length along `+Z`, a spine over one block of teeth. */
export function createCombArchetype(
  params: Pick<
    IGroomingPropDrawParams,
    "id" | "length" | "width" | "mass" | "thickness"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeComb.Affordance,
  AutoMovieArchetypeComb.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawCareItem("comb", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, width, thickness, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeComb.Dimension, number>>;
  const spine: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.4, powers: { width: 1 } }] },
    { width },
  );
  const teeth: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.6, powers: { width: 1 } }] },
    { width },
  );
  const tine: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.6, powers: { thickness: 1 } }] },
    { thickness },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: GROOMING_PROP_DRAW_NAMES.comb,
    dimensions: dimensions.value,
    parts: [
      {
        id: "spine",
        shape: {
          type: "box",
          width: thickness,
          height: spine,
          depth: length,
        },
        color: "#3a3a3a",
      },
      {
        id: "teeth",
        shape: {
          type: "box",
          width: tine,
          height: teeth,
          depth: length,
        },
        color: "#4a4a4a",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "teeth", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "teeth", align: { y: "max" } },
        child: { part: "spine", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "spine",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "lateral",
        aperture: thickness,
        length,
      },
      {
        id: "face",
        kind: "ledge",
        direction: "normal",
        at: {
          part: "teeth",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
