import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { FACING_WEARER } from "./FACING_WEARER";
import { UPRIGHT } from "./UPRIGHT";
import { declareSleeve } from "./declareSleeve";

/**
 * A belt holster, the middle of its loop at the origin and its pouch in front:
 * a sleeve open at the mouth and at the muzzle. The mouth lies below the ride's
 * height by what stands out of it of the pistol, and a hanger carries the pouch
 * from the loop down.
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
  const wall = { dimension: "wall" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const loopThickness = { dimension: "loopThickness" } as const;
  const loopHeight = { dimension: "loopHeight" } as const;
  const loopWidth = { dimension: "loopWidth" } as const;
  const mass = { dimension: "mass" } as const;
  const leather: string = "#2c2f33";
  const mouth = {
    operator: "-",
    left: ride,
    right: { dimension: "exposed" },
  } as const;
  const walls = { operator: "*", left: 2, right: wall } as const;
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
        id: "hanger",
        color: leather,
        shape: {
          type: "box",
          width: loopThickness,
          height: {
            operator: "-",
            left: { operator: "-", left: depth, right: mouth },
            right: { operator: "*", left: 0.5, right: loopHeight },
          },
          depth: loopWidth,
        },
      },
      declareSleeve(
        "pouch",
        leather,
        { across: thickness, along: width, height: depth },
        {
          across: { operator: "-", left: thickness, right: walls },
          along: { operator: "-", left: width, right: walls },
        },
      ),
    ],
    connections: [
      {
        parent: { part: "loop", align: { y: "min" } },
        child: { part: "hanger", align: { y: "max" } },
      },
      {
        parent: { part: "loop", align: { x: "max" }, offset: { y: mouth } },
        child: { part: "pouch", align: { x: "min", z: "max" }, turn: UPRIGHT },
      },
    ],
    sites: [
      {
        id: "socket",
        kind: "socket",
        at: { part: "pouch", align: { z: "max" }, turn: UPRIGHT },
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
