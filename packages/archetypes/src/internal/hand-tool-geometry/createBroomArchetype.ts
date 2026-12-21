import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";
import type { AutoMovieArchetypeBroom } from "../../models/props/tool/AutoMovieArchetypeBroom";
import { declareGroundTool } from "./declareGroundTool";
import { drawLongImplement } from "./drawLongImplement";

/**
 * A broom standing on its bristles. Besides the whole shaft it has one place
 * for the upper hand and one for the lower, at 0.73 and 0.53 of the clear shaft
 * above the head.
 */
export function createBroomArchetype(
  params: AutoMovieArchetypeBroom.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBroom.Affordance,
  LongImplementDrawDimension
> {
  const mass = { dimension: "mass" } as const;
  const shaftDiameter = { dimension: "shaftDiameter" } as const;
  const tool = declareGroundTool(
    {
      height: 0.08,
      depth: 0.05,
      color: "#c9a24a",
      density: 1,
    },
  );
  return {
    type: "model",
    id: params.id ?? "longTool",
    location: params.location,
    name: "broom",
    draw: drawLongImplement("broom", params, seed),
    ...tool,
    sites: [
      ...tool.sites,
      ...([
        { id: "upperGrip", share: 0.73 },
        { id: "lowerGrip", share: 0.53 },
      ] as const).map(
        ({
          id,
          share,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeBroom.Affordance>, LongImplementDrawDimension> => ({
          id,
          kind: "handle",
          symmetry: "round",
          at: {
            part: "shaft",
            align: { y: { share } },
            facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
          },
          grip: "power",
          aperture: shaftDiameter,
        }),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
