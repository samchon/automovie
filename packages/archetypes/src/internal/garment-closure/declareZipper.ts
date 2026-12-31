import type { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";
import { AutoMovieArchetypeGarmentClosure } from "../../models/garment/AutoMovieArchetypeGarmentClosure";
import { GARMENT_FASTENERS } from "../garment-pattern/GARMENT_FASTENERS";

/** ESTIMATE for the default slider's dimensions, mass and finish. */
export function declareZipper(
  { id, teeth, at, body = GARMENT_FASTENERS.slider }: AutoMovieArchetypeGarmentClosure.IZipper,
): AutoMovieArchetypeGarment.IPart {
  const pairs: AutoMovieArchetypeGarment.IPart = AutoMovieArchetypeGarmentClosure.lacing({ id, pairs: teeth });
  // Keep the compiler's count limit even when there is no track for a slider.
  if (!teeth.length) return pairs;
  return {
    ...pairs,
    ...AutoMovieArchetypeGarmentClosure.hardware({
      site: {
        type: "ledge", id, at,
        stops: pairs.closures!.map((pair, i) => ({ closure: pair.id, at: teeth[i]!.at })),
      },
      body,
    }),
  };
}
