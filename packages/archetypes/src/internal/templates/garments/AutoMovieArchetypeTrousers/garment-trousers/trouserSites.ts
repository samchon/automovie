import type { IAutoMovieGarmentSite } from "@automovie/interface";

const SIDES = [
  { side: "left", name: "Left" },
  { side: "right", name: "Right" },
] as const;

/**
 * The places hands touch on trousers besides their pockets: `frontWaistband` beside the
 * centre front, and `leftHem` and `rightHem` in the front of each leg opening.
 *
 * @param waistband The run of the left front's waist that ends at the centre.
 */
export function trouserSites(
  waistband?: string,
): readonly IAutoMovieGarmentSite[] {
  return [
    ...(waistband === undefined ? [] : [{
      type: "ledge" as const,
      id: "frontWaistband",
      at: { type: "run" as const, piece: "leftFront", run: waistband, from: 1 / 2 },
    }]),
    ...SIDES.map(
      ({ side }): IAutoMovieGarmentSite => ({
        type: "ledge",
        id: `${side}Hem`,
        at: { type: "run", piece: `${side}Front`, run: "hem" },
      }),
    ),
  ];
}
