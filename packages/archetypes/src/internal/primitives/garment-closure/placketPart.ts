import type { IAutoMovieGarmentSite, IAutoMovieGarmentSolid } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentClosure } from "../../../primitives/garment/AutoMovieArchetypeGarmentClosure";
import { AutoMovieArchetypeGarmentFastening } from "../../../primitives/garment/AutoMovieArchetypeGarmentFastening";

/**
 * The buttons down a piece, `<prefix>0` at the first mark and so on, each a site with its solid.
 */
export function placketPart({
  prefix,
  piece,
  marks,
  body,
}: AutoMovieArchetypeGarmentClosure.IPlacket): Required<Pick<AutoMovieArchetypeGarmentClosure.IPart, "sites" | "solids">> {
  const sites: IAutoMovieGarmentSite[] = [];
  const solids: IAutoMovieGarmentSolid[] = [];
  marks.forEach((mark, i) => {
    const mount = AutoMovieArchetypeGarmentFastening.hardware({
      site: {
        type: "ledge",
        id: `${prefix}${i}`,
        at: {
          type: "mark",
          piece,
          point: mark.point,
          toward: mark.toward,
        },
      },
      body,
    });
    if (mount.sites) sites.push(...mount.sites);
    if (mount.solids) solids.push(...mount.solids);
  });
  return { sites, solids };
}
