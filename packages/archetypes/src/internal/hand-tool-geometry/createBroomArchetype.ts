import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeBroom } from "../../models/props/tool/AutoMovieArchetypeBroom";
import { declareGroundTool } from "./declareGroundTool";
import { drawLongImplement } from "./drawLongImplement";

/** A broom standing on its bristles, with a shaft for two hands. */
export function createBroomArchetype(
  params: AutoMovieArchetypeBroom.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBroom.Affordance,
  LongImplementDrawDimension
> {
  const mass = { dimension: "mass" } as const;
  return {
    type: "model",
    id: params.id ?? "longTool",
    location: params.location,
    name: "broom",
    draw: drawLongImplement("broom", params, seed),
    ...declareGroundTool(
      {
        height: 0.08,
        depth: 0.05,
        color: "#c9a24a",
        density: 1,
      },
    ),
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
