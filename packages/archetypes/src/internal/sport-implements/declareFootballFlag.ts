import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeFootballFlag } from "../../models/sport/equipment/AutoMovieArchetypeFootballFlag";
import { FOOTBALL_FLAG_LENGTH } from "./FOOTBALL_FLAG_LENGTH";
import { FOOTBALL_FLAG_THICKNESS } from "./FOOTBALL_FLAG_THICKNESS";
import { FOOTBALL_FLAG_WIDTH } from "./FOOTBALL_FLAG_WIDTH";

/** A strip that hangs down along -Y from its socket at the origin. */
export function declareFootballFlag(
  draw: IAutoMovieModelDraw<never>,
  params: AutoMovieArchetypeFootballFlag.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeFootballFlag.Affordance, never> {
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "footballFlag",
    name: "football flag",
    draw,
    parts: [
      {
        id: "strip",
        color: "#e8452c",
        shape: {
          type: "box",
          width: FOOTBALL_FLAG_WIDTH,
          height: FOOTBALL_FLAG_LENGTH,
          depth: FOOTBALL_FLAG_THICKNESS,
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "strip", align: { y: "max" } } },
    ],
    sites: [
      { id: "socket", kind: "socket", at: { part: null } },
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: { part: "strip" },
        grip: "precision",
        aperture: FOOTBALL_FLAG_THICKNESS,
        length: FOOTBALL_FLAG_LENGTH,
      },
      {
        id: "tip",
        kind: "socket",
        at: { part: "strip", align: { y: "min" } },
      },
    ],
    physics: { mass: params.mass, material: "fabric" },
  };
}
