import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeSpoon } from "../../models/props/household/AutoMovieArchetypeSpoon";
import { HAND_TOOL_DRAW_BOWL } from "./HAND_TOOL_DRAW_BOWL";
import type { IHandToolDrawParams } from "./IHandToolDrawParams";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/** A steel spoon, a disc on its handle's end whose far rim ends the length. */
export function createSpoonArchetype(
  params: Pick<
    IHandToolDrawParams,
    "id" | "length" | "gripDiameter" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSpoon.Affordance,
  AutoMovieArchetypeSpoon.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawHandTool("spoon", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const values = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeSpoon.Dimension, number>
  >;
  const { mass } = values;
  const handle = declareToolHandle(
    [
      { factor: 1, powers: { length: 1 } },
      { factor: -2 * HAND_TOOL_DRAW_BOWL },
    ],
    values,
    { steel: true, precision: true },
  );
  const centre: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -HAND_TOOL_DRAW_BOWL },
      ],
    },
    values,
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "spoon",
    dimensions: dimensions.value,
    parts: [
      handle.part,
      {
        id: "bowl",
        shape: {
          type: "strut",
          radius: HAND_TOOL_DRAW_BOWL,
          from: { part: null, offset: { y: centre, z: -0.001 } },
          to: { part: null, offset: { y: centre, z: 0.001 } },
        },
        color: "#b9bcc0",
        surface: "steel",
      },
    ],
    sites: [
      handle.site,
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "bowl",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: {
      mass,
      material: "composite",
      acoustic: "metal",
      rests: "steel",
    },
  });
}
