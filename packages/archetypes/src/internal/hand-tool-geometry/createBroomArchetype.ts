import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";
import type { AutoMovieArchetypeBroom } from "../../models/props/tool/AutoMovieArchetypeBroom";
import { BROOM_HEAD } from "./BROOM_HEAD";
import { declareGroundTool } from "./declareGroundTool";
import { drawLongImplement } from "./drawLongImplement";

/** A broom standing on its bristles, with a place on its shaft for each hand. */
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
      height: BROOM_HEAD,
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
        { id: "upperGrip", height: { dimension: "upperGripHeight" } },
        { id: "lowerGrip", height: { dimension: "lowerGripHeight" } },
      ] as const).map(
        ({
          id,
          height,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeBroom.Affordance>, LongImplementDrawDimension> => ({
          id,
          kind: "handle",
          symmetry: "round",
          at: {
            part: null,
            offset: { y: height },
            facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
          },
          grip: "power",
          aperture: shaftDiameter,
        }),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
