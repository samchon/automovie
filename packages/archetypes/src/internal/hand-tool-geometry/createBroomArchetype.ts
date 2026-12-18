import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBroom } from "../../models/props/tool/AutoMovieArchetypeBroom";
import type { ILongImplementDrawParams } from "./ILongImplementDrawParams";
import { LONG_IMPLEMENT_DRAW_HEAD_WIDTH } from "./LONG_IMPLEMENT_DRAW_HEAD_WIDTH";
import { declareGroundTool } from "./declareGroundTool";
import { drawLongImplement } from "./drawLongImplement";

/** A broom standing on its bristles, with a shaft for two hands. */
export function createBroomArchetype(
  params: Pick<
    ILongImplementDrawParams,
    "id" | "length" | "shaftDiameter" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBroom.Affordance,
  AutoMovieArchetypeBroom.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawLongImplement("broom", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const values = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeBroom.Dimension, number>
  >;
  const { mass } = values;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "broom",
    dimensions: dimensions.value,
    ...declareGroundTool(
      {
        width: LONG_IMPLEMENT_DRAW_HEAD_WIDTH,
        height: 0.08,
        depth: 0.05,
        color: "#c9a24a",
        density: 1,
      },
      values,
    ),
    physics: { mass, material: "composite", acoustic: "wood" },
  });
}
