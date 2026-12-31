import type { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type {
  IAutoMovieGarmentSite,
  IAutoMovieGarmentSolid,
} from "@automovie/interface";

import { AutoMovieArchetypeGarmentClosure } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentClosure";
import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";

/** A rolled cuff exposes the inner side of its rim and any attached button. */
export function cuffPart(
  { left, right, button }: AutoMovieArchetypeShirt.ICuffsOptions,
): Required<Pick<AutoMovieArchetypeGarmentPiece.IPart, "sites" | "solids">> {
  const sites: IAutoMovieGarmentSite[] = [];
  const solids: IAutoMovieGarmentSolid[] = [];
  for (const side of ["left", "right"] as const) {
    const { rolled } = side === "left" ? left : (right ?? left);
    const face = rolled === undefined ? {} : { side: "inner" as const };
    const piece = `${side}.front.cuff`;
    sites.push({
      type: "ledge",
      id: `${side}CuffEdge`,
      ...face,
      at: { type: "run", piece, run: "rim" },
    });
    if (button !== undefined) {
      const mount = AutoMovieArchetypeGarmentClosure.hardware({
        site: {
          type: "ledge",
          id: `${side}CuffButton`,
          ...face,
          at: { type: "run", piece, run: "outer" },
        },
        body: button,
      });
      sites.push(...(mount.sites ?? []));
      solids.push(...(mount.solids ?? []));
    }
  }
  return { sites, solids };
}
