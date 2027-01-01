import type { AutoMovieArchetypeGarmentClosure } from "../../../primitives/garment/AutoMovieArchetypeGarmentClosure";
import { GARMENT_FASTENERS } from "./GARMENT_FASTENERS";
import { AutoMovieArchetypeGarmentFastening } from "../../../primitives/garment/AutoMovieArchetypeGarmentFastening";

/** ESTIMATE for the default button's dimensions, density and finish. */
export function declareButton({
  at,
  body = GARMENT_FASTENERS.shirtButton,
  ...pair
}: AutoMovieArchetypeGarmentClosure.IButton): AutoMovieArchetypeGarmentClosure.IPart {
  return {
    ...AutoMovieArchetypeGarmentFastening.hardware({
      site: { type: "ledge", id: pair.id, at },
      body,
    }),
    closures: [pair],
  };
}
