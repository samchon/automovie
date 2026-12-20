import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeTableKnife } from "../../models/props/tool/AutoMovieArchetypeTableKnife";
import { HAND_TOOL_DRAW_KNIFE_THICKNESS } from "./HAND_TOOL_DRAW_KNIFE_THICKNESS";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/**
 * A table knife, its butt on the origin and its blade toward `+Y`, the spine
 * toward `-Z` and the edge toward `+Z`.
 */
export function createTableKnifeArchetype(
  params: AutoMovieArchetypeTableKnife.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTableKnife.Affordance,
  HandToolDrawDimension
> {
  const length = { dimension: "length" } as const;
  const blade = { dimension: "blade" } as const;
  const bladeWidth = { dimension: "bladeWidth" } as const;
  const mass = { dimension: "mass" } as const;
  const handle = declareToolHandle(
    { operator: "-", left: length, right: blade },
    { precision: true },
  );
  const thickness = { operator: "*", left: HAND_TOOL_DRAW_KNIFE_THICKNESS, right: bladeWidth } as const;
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "knife",
    draw: drawHandTool("knife", params, seed),
    parts: [
      handle.part,
      {
        id: "blade",
        shape: {
          type: "box",
          width: thickness,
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
  };
}
