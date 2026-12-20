import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeFishingRod } from "../../models/props/tool/AutoMovieArchetypeFishingRod";
import { LONG_IMPLEMENT_DRAW_ROD_GRIP } from "./LONG_IMPLEMENT_DRAW_ROD_GRIP";
import { drawLongImplement } from "./drawLongImplement";

/** A fishing rod standing on its butt, gripped there and casting from its tip. */
export function createFishingRodArchetype(
  params: AutoMovieArchetypeFishingRod.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFishingRod.Affordance,
  LongImplementDrawDimension
> {
  const mass = { dimension: "mass" } as const;
  const shaftDiameter = { dimension: "shaftDiameter" } as const;
  const length = { dimension: "length" } as const;
  const radius = { operator: "*", left: 0.5, right: shaftDiameter } as const;
  return {
    type: "model",
    id: params.id ?? "longTool",
    location: params.location,
    name: "fishingRod",
    draw: drawLongImplement("fishingRod", params, seed),
    parts: [
      {
        id: "rod",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: length } },
        },
        color: "#2c2f33",
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "rod",
          align: { y: "min" },
          offset: { y: LONG_IMPLEMENT_DRAW_ROD_GRIP / 2 },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "power",
        aperture: shaftDiameter,
        length: LONG_IMPLEMENT_DRAW_ROD_GRIP,
      },
      {
        id: "tip",
        kind: "surface",
        direction: "along",
        at: { part: "rod", align: { y: "max" } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
