import type { AutoMovieArchetypeGarmentClosure } from "../../../primitives/garment/AutoMovieArchetypeGarmentClosure";
import { solidAt } from "./solidAt";

/** Fix one hardware solid at its site and follow the site condition. */
export function declareHardware({
  site,
  body,
}: AutoMovieArchetypeGarmentClosure.IHardware): AutoMovieArchetypeGarmentClosure.IPart {
  return {
    sites: [site],
    solids: [{ ...solidAt(site.id, body), when: site.when }],
  };
}
