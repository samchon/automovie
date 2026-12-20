import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { FACING_WEARER } from "./FACING_WEARER";

/**
 * A quiver standing on its bottom at the origin, its arrows' places spread
 * evenly over the mouth.
 */
export function declareQuiver(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeHolster.Dimension>,
  params: { location: IAutoMovieCompilerLocation; id?: string },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHolster.Affordance,
  AutoMovieArchetypeHolster.Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const slots = { dimension: "slots" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "holster",
    name: "quiver",
    draw,
    parts: [
      {
        id: "tube",
        color: "#6b4a2b",
        shape: { type: "cylinder", radius, height: length },
      },
    ],
    repeats: [
      {
        course: { type: "offset", offset: {} },
        count: slots,
        first: 1,
        sites: [
          {
            id: "slot",
            kind: "socket",
            at: {
              part: "tube",
              align: { y: "max" },
              spread: { index: "copy", radius },
            },
          },
        ],
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "tube", align: { y: "min" } } },
    ],
    sites: [
      { id: "socket", kind: "socket", at: { part: "tube", align: { y: "max" } } },
      {
        id: "belt",
        kind: "hook",
        at: {
          part: "tube",
          align: { x: "min", y: "max" },
          facing: FACING_WEARER,
        },
      },
      {
        id: "strap",
        kind: "hook",
        at: { part: "tube", align: { x: "min" }, facing: FACING_WEARER },
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
