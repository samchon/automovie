import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeFootballFlag } from "../../models/sport/equipment/AutoMovieArchetypeFootballFlag";
import { FOOTBALL_FLAG_LENGTH } from "./FOOTBALL_FLAG_LENGTH";
import { FOOTBALL_FLAG_THICKNESS } from "./FOOTBALL_FLAG_THICKNESS";
import { FOOTBALL_FLAG_WIDTH } from "./FOOTBALL_FLAG_WIDTH";

/** A strip that hangs down along -Y from its socket at the origin. */
export function declareFootballFlag(
  dimensions: IAutoMovieModelDimensions<never>,
  id: string | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypeFootballFlag.Affordance, never> {
  return {
    id,
    name: "football flag",
    dimensions,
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
      { id: "grip", kind: "handle", at: { part: "strip" } },
      {
        id: "tip",
        kind: "socket",
        at: { part: "strip", align: { y: "min" } },
      },
    ],
    // A flag's nominal mass, kilograms; provisional.
    physics: { mass: 0.02, material: "fabric" },
  };
}
