import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeMop } from "../../models/props/tool/AutoMovieArchetypeMop";
import { MOP_PAD } from "./MOP_PAD";
import { declareGroundTool } from "./declareGroundTool";
import { drawLongImplement } from "./drawLongImplement";

/** A mop standing on its pad, with a place on its shaft for each hand. */
export function createMopArchetype(
  params: AutoMovieArchetypeMop.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMop.Affordance,
  LongImplementDrawDimension
> {
  const mass = { dimension: "mass" } as const;
  const shaftDiameter = { dimension: "shaftDiameter" } as const;
  const tool = declareGroundTool(
    {
      height: MOP_PAD,
      depth: 0.12,
      color: "#c9a24a",
      density: 1,
    },
  );
  return {
    type: "model",
    id: params.id ?? "longTool",
    location: params.location,
    name: "mop",
    draw: drawLongImplement("mop", params, seed),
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
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeMop.Affordance>, LongImplementDrawDimension> => ({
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
