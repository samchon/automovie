import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeScrewdriver } from "../../props/tool/AutoMovieArchetypeScrewdriver";
import type { IHandToolDrawParams } from "./IHandToolDrawParams";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/** A screwdriver, its butt on the origin and its steel shank toward `+Y`. */
export function createScrewdriverArchetype(
  params: Pick<
    IHandToolDrawParams,
    "id" | "length" | "gripDiameter" | "mass" | "blade"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeScrewdriver.Affordance,
  AutoMovieArchetypeScrewdriver.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawHandTool("screwdriver", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, blade, gripDiameter, mass } = dimensions.value
    .values as Readonly<
    Record<AutoMovieArchetypeScrewdriver.Dimension, number>
  >;
  const handle = declareToolHandle(length - blade, gripDiameter / 2, {
    round: true,
  });
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "screwdriver",
    dimensions: dimensions.value,
    parts: [
      handle.part,
      {
        id: "shank",
        shape: {
          type: "strut",
          radius: 0.003,
          from: { part: "handle", align: { y: "max" } },
          to: { part: "handle", align: { y: "max" }, offset: { y: blade } },
        },
        color: "#b9bcc0",
        density: 11,
      },
    ],
    sites: [
      handle.site,
      {
        id: "face",
        kind: "surface",
        direction: "along",
        at: { part: "shank", align: { y: "max" } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  });
}
