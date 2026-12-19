import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeShovel } from "../../models/props/tool/AutoMovieArchetypeShovel";
import { combine } from "../model-laws/combine";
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
  const values = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeShovel.Dimension, number>
  >;
  const { shaftDiameter, mass } = values;
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { shaftDiameter: 1 } }] },
    values,
  );
  // The cross bar's axis lies a radius under the tool's length, and the yoke
  // fills what the bar leaves of the D grip's ten centimetres.
  const bar: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -0.5, powers: { shaftDiameter: 1 } },
      ],
    },
    values,
  );
  const yoke: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.1 }, { factor: -1, powers: { shaftDiameter: 1 } }] },
    values,
  );
  const tool = declareGroundTool(
    {
      width: LONG_IMPLEMENT_DRAW_BLADE_WIDTH,
      height: 0.29,
      depth: 0.004,
      color: "#6c7076",
      density: 8,
    },
    values,
    0.1,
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
            offset: { x: combine([-0.5, LONG_IMPLEMENT_DRAW_D_GRIP]), y: bar },
          },
          to: {
            part: null,
            offset: { x: combine([0.5, LONG_IMPLEMENT_DRAW_D_GRIP]), y: bar },
          },
        },
        color: "#b98d5b",
      },
      {
        id: "yoke",
        shape: {
          type: "box",
          width: 0.12,
          height: yoke,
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
