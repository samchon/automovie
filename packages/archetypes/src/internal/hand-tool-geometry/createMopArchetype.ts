import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { IAutoMovieModelSite } from "@automovie/interface";

import type { AutoMovieArchetypeMop } from "../../models/props/tool/AutoMovieArchetypeMop";
import { MOP_PAD } from "./MOP_PAD";
import { declareGroundTool } from "./declareGroundTool";
import { drawLongImplement } from "./drawLongImplement";

/**
 * A mop standing on its pad. Besides the whole shaft it has one place for the
 * upper hand and one for the lower, at 0.73 and 0.53 of the clear shaft above
 * the pad.
 */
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
        { id: "upperGrip", share: 0.73 },
        { id: "lowerGrip", share: 0.53 },
      ] as const).map(
        ({
          id,
          share,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeMop.Affordance>, LongImplementDrawDimension> => ({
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
