import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeLadle } from "../../props/household/AutoMovieArchetypeLadle";
import type { IHandToolDrawParams } from "./IHandToolDrawParams";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/** A steel ladle, its handle from Y zero and its rounded bowl beyond. */
export function createLadleArchetype(
  params: Pick<
    IHandToolDrawParams,
    "id" | "length" | "gripDiameter" | "mass" | "bowl"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLadle.Affordance,
  AutoMovieArchetypeLadle.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawHandTool("ladle", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, bowl, gripDiameter, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeLadle.Dimension, number>>;
  const handle = declareToolHandle(length - bowl, gripDiameter / 2, {
    steel: true,
    precision: true,
  });
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "ladle",
    dimensions: dimensions.value,
    parts: [
      handle.part,
      {
        id: "bowl",
        shape: { type: "sphere", radius: bowl / 2 },
        color: "#b9bcc0",
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: { part: "handle", align: { y: "max" } },
        child: { part: "bowl", align: { y: "min" } },
      },
    ],
    sites: [
      handle.site,
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "bowl",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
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
