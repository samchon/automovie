import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeHammer } from "../../models/props/tool/AutoMovieArchetypeHammer";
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
  const values = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeHammer.Dimension, number>
  >;
  const { mass } = values;
  // The shaft ends where the head, three centimetres tall, sits on it.
  const handle = declareToolHandle(
    [{ factor: 1, powers: { length: 1 } }, { factor: -0.03 }],
    values,
    { atButt: true },
  );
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
