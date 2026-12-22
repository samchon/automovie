import type { IAutoMovieGarmentSite } from "@automovie/interface";

/**
 * The places on both cuffs: `<side>CuffEdge` in the front of the rim, and
 * `<side>CuffButton` along the outer seam, where a buttoned cuff closes.
 */
export function cuffSites(
  buttoned: boolean,
): readonly IAutoMovieGarmentSite[] {
  return (["left", "right"] as const).flatMap(
    (side): IAutoMovieGarmentSite[] => [
      {
        type: "ledge",
        id: `${side}CuffEdge`,
        at: { type: "run", piece: `${side}.front.cuff`, run: "rim" },
      },
      ...(buttoned
        ? [
            {
              type: "ledge",
              id: `${side}CuffButton`,
              at: { type: "run", piece: `${side}.front.cuff`, run: "outer" },
            } as const,
          ]
        : []),
    ],
  );
}
