import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeShovel } from "../../props/tool/AutoMovieArchetypeShovel";
import type { ILongImplementDrawParams } from "./ILongImplementDrawParams";
import { LONG_IMPLEMENT_DRAW_BLADE_WIDTH } from "./LONG_IMPLEMENT_DRAW_BLADE_WIDTH";
import { LONG_IMPLEMENT_DRAW_D_GRIP } from "./LONG_IMPLEMENT_DRAW_D_GRIP";
import { declareGroundTool } from "./declareGroundTool";
import { drawLongImplement } from "./drawLongImplement";

/**
 * A shovel standing on its blade's edge. A yoke on the shaft's end carries the
 * cross bar of the D grip, which is held from above.
 */
export function createShovelArchetype(
  params: Pick<
    ILongImplementDrawParams,
    "id" | "length" | "shaftDiameter" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeShovel.Affordance,
  AutoMovieArchetypeShovel.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawLongImplement("shovel", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, shaftDiameter, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeShovel.Dimension, number>
  >;
  const radius: number = shaftDiameter / 2;
  const bar: number = length - radius;
  const tool = declareGroundTool(
    {
      width: LONG_IMPLEMENT_DRAW_BLADE_WIDTH,
      height: 0.29,
      depth: 0.004,
      color: "#6c7076",
      density: 8,
    },
    radius,
    length - 0.1,
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "shovel",
    dimensions: dimensions.value,
    parts: [
      ...tool.parts,
      {
        id: "grip",
        shape: {
          type: "strut",
          radius,
          from: {
            part: null,
            offset: { x: -LONG_IMPLEMENT_DRAW_D_GRIP / 2, y: bar },
          },
          to: {
            part: null,
            offset: { x: LONG_IMPLEMENT_DRAW_D_GRIP / 2, y: bar },
          },
        },
        color: "#b98d5b",
      },
      {
        id: "yoke",
        shape: {
          type: "box",
          width: 0.12,
          height: 0.1 - shaftDiameter,
          depth: 0.01,
        },
        color: "#b98d5b",
        density: 0.2,
      },
    ],
    connections: [
      ...tool.connections,
      {
        parent: { part: "shaft", align: { y: "max" } },
        child: { part: "yoke", align: { y: "min" } },
      },
    ],
    sites: [
      ...tool.sites,
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "grip",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        grip: "power",
        aperture: shaftDiameter,
        length: LONG_IMPLEMENT_DRAW_D_GRIP,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  });
}
