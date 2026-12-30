import type { IAutoMovieGarmentSite, IAutoMovieGarmentSolid } from "@automovie/interface";

import { AutoMovieArchetypeGarmentClosure as Closure } from "../../models/garment/AutoMovieArchetypeGarmentClosure";
import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";

/** A rolled cuff exposes the inner side of its rim and any attached button. */
export function cuffSites(
  params: Pick<Shirt.IParams, "left" | "right">,
  button?: IAutoMovieGarmentSolid.IBody,
): {
  readonly sites: readonly IAutoMovieGarmentSite[];
  readonly solids: readonly IAutoMovieGarmentSolid[];
} {
  const sites: IAutoMovieGarmentSite[] = [];
  const solids: IAutoMovieGarmentSolid[] = [];
  for (const side of ["left", "right"] as const) {
    const { rolled } = params[side] ?? params.left;
    const face = rolled === undefined ? {} : { side: "inner" as const };
    const piece = `${side}.front.cuff`;
    sites.push({
      type: "ledge",
      id: `${side}CuffEdge`,
      ...face,
      at: { type: "run", piece, run: "rim" },
    });
    if (button !== undefined) {
      const mount = Closure.hardware({
        site: {
          type: "ledge",
          id: `${side}CuffButton`,
          ...face,
          at: { type: "run", piece, run: "outer" },
        },
        body: button,
      });
      sites.push(...mount.sites!);
      solids.push(...mount.solids!);
    }
  }
  return { sites, solids };
}
