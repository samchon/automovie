import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoxingGlove } from "../../models/gym/AutoMovieArchetypeBoxingGlove";
import { BOXING_GLOVE_CUFF } from "./BOXING_GLOVE_CUFF";

/**
 * A glove lying on its palm, the fist toward `+Z` and the cuff back along
 * `-Z`.
 */
export function declareBoxingGlove(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeBoxingGlove.Dimension>,
  params: AutoMovieArchetypeBoxingGlove.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBoxingGlove.Affordance,
  AutoMovieArchetypeBoxingGlove.Dimension
> {
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const cuff = { dimension: "cuff" } as const;
  const mass = { dimension: "mass" } as const;
  const along = { x: 1, y: 0, z: 0 };
  return {
    type: "model", location: params.location, id: params.id ?? "boxingGlove",
    name: "boxing glove",
    draw,
    parts: [
      {
        id: "fist",
        color: "#b3262d",
        shape: { type: "box", width, height, depth: length },
      },
      {
        id: "cuff",
        color: "#b3262d",
        shape: {
          type: "box",
          width: { operator: "*", left: BOXING_GLOVE_CUFF, right: width },
          height: { operator: "*", left: BOXING_GLOVE_CUFF, right: height },
          depth: cuff,
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "fist", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "fist", align: { y: "min", z: "min" } },
        child: { part: "cuff", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
      {
        id: "wear",
        kind: "socket",
        at: { part: "fist", facing: { out: { x: 0, y: 0, z: -1 }, along } },
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "fist",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along },
        },
        width,
        depth: height,
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
