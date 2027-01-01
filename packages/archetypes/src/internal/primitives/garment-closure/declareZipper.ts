import type { AutoMovieArchetypeGarmentClosure } from "../../../primitives/garment/AutoMovieArchetypeGarmentClosure";
import { GARMENT_FASTENERS } from "./GARMENT_FASTENERS";
import { AutoMovieArchetypeGarmentFastening } from "../../../primitives/garment/AutoMovieArchetypeGarmentFastening";

/** ESTIMATE for the default slider's dimensions, mass and finish. */
export function declareZipper({
  id,
  teeth,
  at,
  body = GARMENT_FASTENERS.slider,
}: AutoMovieArchetypeGarmentClosure.IZipper): AutoMovieArchetypeGarmentClosure.IPart {
  const pairs: AutoMovieArchetypeGarmentClosure.IPart = AutoMovieArchetypeGarmentFastening.lacing({ id, pairs: teeth });
  // Keep the compiler's count limit even when there is no track for a slider.
  if (!teeth.length) return pairs;
  return {
    ...pairs,
    ...AutoMovieArchetypeGarmentFastening.hardware({
      site: {
        type: "ledge",
        id,
        at,
        stops: pairs.closures!.map((pair, i) => ({
          closure: pair.id,
          at: teeth[i]!.at,
        })),
      },
      body,
    }),
  };
}
