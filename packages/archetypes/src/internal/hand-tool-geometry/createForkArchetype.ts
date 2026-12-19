import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeFork } from "../../models/props/household/AutoMovieArchetypeFork";
import { HAND_TOOL_DRAW_TINES } from "./HAND_TOOL_DRAW_TINES";
import type { IHandToolDrawParams } from "./IHandToolDrawParams";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/** A steel fork with its butt at Y zero and its tines toward `+Y`. */
export function createForkArchetype(
  params: Pick<
    IHandToolDrawParams,
    "id" | "length" | "gripDiameter" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeFork.Affordance,
  AutoMovieArchetypeFork.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawHandTool("fork", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const values = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeFork.Dimension, number>
  >;
  const { mass } = values;
  const handle = declareToolHandle(
    [
      { factor: 1, powers: { length: 1 } },
      { factor: -HAND_TOOL_DRAW_TINES.length },
    ],
    values,
    { steel: true, precision: true },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "fork",
    dimensions: dimensions.value,
    parts: [
      handle.part,
      {
        id: "tines",
        shape: {
          type: "box",
          width: HAND_TOOL_DRAW_TINES.width,
          height: HAND_TOOL_DRAW_TINES.length,
          depth: 0.002,
        },
        color: "#b9bcc0",
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: { part: "handle", align: { y: "max" } },
        child: { part: "tines", align: { y: "min" } },
      },
    ],
    sites: [
      handle.site,
      {
        id: "face",
        kind: "surface",
        direction: "along",
        at: { part: "tines", align: { y: "max" } },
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
