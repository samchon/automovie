import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelSite } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeMop } from "../../props/tool/AutoMovieArchetypeMop";
import type { ILongImplementDrawParams } from "./ILongImplementDrawParams";
import { LONG_IMPLEMENT_DRAW_HEAD_WIDTH } from "./LONG_IMPLEMENT_DRAW_HEAD_WIDTH";
import { MOP_PAD } from "./MOP_PAD";
import { declareGroundTool } from "./declareGroundTool";
import { drawLongImplement } from "./drawLongImplement";

/**
 * A mop standing on its pad. Besides the whole shaft it has one place for the
 * upper hand and one for the lower, at 0.73 and 0.53 of the clear shaft above
 * the pad.
 */
export function createMopArchetype(
  params: Pick<
    ILongImplementDrawParams,
    "id" | "length" | "shaftDiameter" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeMop.Affordance,
  AutoMovieArchetypeMop.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawLongImplement("mop", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, shaftDiameter, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeMop.Dimension, number>
  >;
  const tool = declareGroundTool(
    {
      width: LONG_IMPLEMENT_DRAW_HEAD_WIDTH,
      height: MOP_PAD,
      depth: 0.12,
      color: "#c9a24a",
      density: 1,
    },
    shaftDiameter / 2,
    length,
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "mop",
    dimensions: dimensions.value,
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
        }): IAutoMovieModelSite<AutoMovieArchetypeMop.Affordance> => ({
          id,
          kind: "handle",
          symmetry: "round",
          at: {
            part: "shaft",
            align: { y: "min" },
            offset: { y: share * (length - MOP_PAD) },
            facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
          },
          grip: "power",
          aperture: shaftDiameter,
        }),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  });
}
