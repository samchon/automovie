import type { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";
import type { AutoMovieArchetypeGarmentClosure } from "../../models/garment/AutoMovieArchetypeGarmentClosure";
import { solidAt } from "../garment-pattern/solidAt";

export function declareHardware({ site, body }: AutoMovieArchetypeGarmentClosure.IHardware): AutoMovieArchetypeGarment.IPart {
  return {
    sites: [site],
    solids: [{ ...solidAt(site.id, body), when: site.when }],
  };
}
