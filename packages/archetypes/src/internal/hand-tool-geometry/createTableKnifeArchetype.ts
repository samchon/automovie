import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeTableKnife } from "../../props/tool/AutoMovieArchetypeTableKnife";
import { HAND_TOOL_DRAW_KNIFE_THICKNESS } from "./HAND_TOOL_DRAW_KNIFE_THICKNESS";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/**
 * A table knife, its butt on the origin and its blade toward `+Y`, the spine
 * toward `-Z` and the edge toward `+Z`.
 */
export function createTableKnifeArchetype(
  params: AutoMovieArchetypeTableKnife.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTableKnife.Affordance,
  AutoMovieArchetypeTableKnife.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawHandTool("knife", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, blade, bladeWidth, gripDiameter, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeTableKnife.Dimension, number>>;
  const handle = declareToolHandle(length - blade, gripDiameter / 2, {
    precision: true,
  });
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "knife",
    dimensions: dimensions.value,
    parts: [
      handle.part,
      {
        id: "blade",
        shape: {
          type: "box",
          width: bladeWidth * HAND_TOOL_DRAW_KNIFE_THICKNESS,
          height: blade,
          depth: bladeWidth,
        },
        color: "#b9bcc0",
      },
    ],
    connections: [
      {
        parent: { part: "handle", align: { y: "max" } },
        child: { part: "blade", align: { y: "min" } },
      },
    ],
    sites: [
      handle.site,
      {
        id: "face",
        kind: "ledge",
        direction: "normal",
        at: {
          part: "blade",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
        },
        length: blade,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  });
}
