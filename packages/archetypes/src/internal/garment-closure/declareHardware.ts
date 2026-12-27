import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import type { AutoMovieArchetypeGarmentClosure as C } from "../../models/garment/AutoMovieArchetypeGarmentClosure";
import { solidAt } from "../garment-pattern/solidAt";

export function declareHardware({ site, body }: C.IHardware): G.IPart {
  return {
    sites: [site],
    solids: [{ ...solidAt(site.id, body), when: site.when }],
  };
}
