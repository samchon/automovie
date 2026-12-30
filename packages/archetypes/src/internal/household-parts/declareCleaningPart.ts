import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCleaning } from "../../models/props/household/AutoMovieArchetypeCleaning";
import { scaled } from "../authored-measures/scaled";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";

/** A folded cloth or a sponge, flat over the origin. */
export function declareCleaningPart(
  params: AutoMovieArchetypeCleaning.IPartParams,
  sizes: typeof AutoMovieArchetypeCleaning.SIZES,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeCleaning.Kind = params.kind ?? "cloth";
  const matter = kind === "cloth" ? "fabric" : "foam";
  const { size, kg } = ownSizes(sizes[kind], params);
  const { width, length, thickness } = size;
  return declareObjectPart({
    kg,
    pieces: {
      body: boxPiece([width, thickness, length], {
        matter,
        ...(params.color !== undefined ? { color: params.color } : {}),
        at: [0, thickness, 0],
        mount: [0, scaled<string>(0.5, thickness), 0],
        yields: params.kind === "sponge"
          ? params.squeeze
          : params.sheet && { type: "sheet", along: "z", ...params.sheet },
        bevel: scaled<string>(0.2, thickness),
      }),
    },
    sites: {
      grip: {
        at: [0, thickness, 0],
        surface: { type: "rectangle", width: scaled<string>(0.5, width), depth: scaled<string>(0.5, length) },
        matter,
      },
      face: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width, depth: length },
        matter,
      },
    },
  });
}
