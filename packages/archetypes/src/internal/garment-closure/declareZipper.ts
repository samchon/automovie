import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import type { AutoMovieArchetypeGarmentClosure as C } from "../../models/garment/AutoMovieArchetypeGarmentClosure";
import { GARMENT_FASTENERS } from "../garment-pattern/GARMENT_FASTENERS";
import { declareHardware } from "./declareHardware";
import { declarePairs } from "./declarePairs";

/** ESTIMATE for the default slider's dimensions, mass and finish. */
export function declareZipper(
  { id, teeth, at, body = GARMENT_FASTENERS.slider }: C.IZipper,
): G.IPart {
  const pairs: G.IPart = declarePairs({ id, pairs: teeth });
  return {
    ...pairs,
    ...declareHardware({
      site: {
        type: "ledge", id, at,
        stops: pairs.closures!.map((pair, i) => ({ closure: pair.id, at: teeth[i]!.at })),
      },
      body,
    }),
  };
}
