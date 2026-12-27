import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import type { AutoMovieArchetypeGarmentClosure as C } from "../../models/garment/AutoMovieArchetypeGarmentClosure";
import { GARMENT_FASTENERS } from "../garment-pattern/GARMENT_FASTENERS";
import { declareHardware } from "./declareHardware";

/** ESTIMATE for the default button's dimensions, density and finish. */
export function declareButton(
  { at, body = GARMENT_FASTENERS.shirtButton, ...pair }: C.IButton,
): G.IPart {
  return {
    ...declareHardware({ site: { type: "ledge", id: pair.id, at }, body }),
    closures: [pair],
  };
}
