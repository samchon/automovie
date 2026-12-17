import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeHammer } from "../../props/tool/AutoMovieArchetypeHammer";
import type { IHandToolDrawParams } from "./IHandToolDrawParams";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/** A hammer, its shaft along `+Y` and a steel head across the shaft's top. */
export function createHammerArchetype(
  params: Pick<
    IHandToolDrawParams,
    "id" | "length" | "gripDiameter" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHammer.Affordance,
  AutoMovieArchetypeHammer.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawHandTool("hammer", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, gripDiameter, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeHammer.Dimension, number>
  >;
  const handle = declareToolHandle(length - 0.03, gripDiameter / 2, {
    atButt: true,
  });
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "hammer",
    dimensions: dimensions.value,
    parts: [
      handle.part,
      {
        id: "head",
        shape: { type: "box", width: 0.028, height: 0.03, depth: 0.11 },
        color: "#55595f",
        density: 11,
      },
    ],
    connections: [
      {
        parent: { part: "handle", align: { y: "max" } },
        child: { part: "head", align: { y: "min" } },
      },
    ],
    sites: [
      handle.site,
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "head",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  });
}
