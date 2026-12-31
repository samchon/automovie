import type { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";
import { AutoMovieArchetypeGarmentClosure } from "../../models/garment/AutoMovieArchetypeGarmentClosure";
import { GARMENT_FASTENERS } from "../garment-pattern/GARMENT_FASTENERS";

/** ESTIMATE for the default button's dimensions, density and finish. */
export function declareButton(
  { at, body = GARMENT_FASTENERS.shirtButton, ...pair }: AutoMovieArchetypeGarmentClosure.IButton,
): AutoMovieArchetypeGarment.IPart {
  return {
    ...AutoMovieArchetypeGarmentClosure.hardware({ site: { type: "ledge", id: pair.id, at }, body }),
    closures: [pair],
  };
}
