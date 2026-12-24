import type { IAutoMovieGarmentSite } from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";

/**
 * The places on both cuffs: `<side>CuffEdge` in the front of the rim, and
 * `<side>CuffButton` along the outer seam, where a buttoned cuff closes. A
 * rolled cuff shows its inner side, so its sites are stated there.
 */
export function cuffSites(
  params: Pick<Shirt.IParams, "left" | "right">,
  buttoned: boolean,
): readonly IAutoMovieGarmentSite[] {
  return (["left", "right"] as const).flatMap(
    (side): IAutoMovieGarmentSite[] => {
      const { rolled } = params[side] ?? params.left;
      const face = rolled === undefined ? {} : ({ side: "inner" } as const);
      return [
        {
          type: "ledge",
          id: `${side}CuffEdge`,
          ...face,
          at: { type: "run", piece: `${side}.front.cuff`, run: "rim" },
        },
        ...(buttoned
          ? [
              {
                type: "ledge",
                id: `${side}CuffButton`,
                ...face,
                at: { type: "run", piece: `${side}.front.cuff`, run: "outer" },
              } as const,
            ]
          : []),
      ];
    },
  );
}
