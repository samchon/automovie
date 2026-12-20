import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { FACING_WEARER } from "./FACING_WEARER";

/**
 * A belt holster, the middle of its loop at the origin and its pouch in front,
 * the mouth at the ride's height.
 */
export function declareHolster(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeHolster.Dimension>,
  params: { location: IAutoMovieCompilerLocation; id?: string },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHolster.Affordance,
  AutoMovieArchetypeHolster.Dimension
> {
  const ride = { dimension: "ride" } as const;
  const depth = { dimension: "depth" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const loopThickness = { dimension: "loopThickness" } as const;
  const loopHeight = { dimension: "loopHeight" } as const;
  const loopWidth = { dimension: "loopWidth" } as const;
  const mass = { dimension: "mass" } as const;
  const leather: string = "#2c2f33";
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "holster",
    name: "belt holster",
    draw,
    parts: [
      {
        id: "loop",
        color: leather,
        shape: {
          type: "box",
          width: loopThickness,
          height: loopHeight,
          depth: loopWidth,
        },
      },
      {
        id: "pouch",
        color: leather,
        shape: {
          type: "box",
          width: thickness,
          height: depth,
          depth: width,
        },
      },
    ],
    connections: [
      {
        parent: { part: "loop", align: { x: "max" }, offset: { y: ride } },
        child: { part: "pouch", align: { x: "min", y: "max" } },
      },
    ],
    sites: [
      {
        id: "socket",
        kind: "socket",
        at: { part: "pouch", align: { y: "max" } },
      },
      {
        id: "belt",
        kind: "hook",
        at: { part: "loop", facing: FACING_WEARER },
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
