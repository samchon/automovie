import type { IAutoMovieGarmentSite } from "@automovie/interface";

const SIDES = [
  { side: "left", name: "Left" },
  { side: "right", name: "Right" },
] as const;

/**
 * The places hands touch on trousers besides their pockets: `waistbandFront` beside the
 * centre front, and `hemLeft` and `hemRight` in the front of each leg opening.
 *
 * @param waistband The run of the left front's waist that ends at the centre.
 */
export function trouserSites(waistband: string): readonly IAutoMovieGarmentSite[] {
  return [
    {
      type: "ledge",
      id: "waistbandFront",
      at: { type: "run", piece: "leftFront", run: waistband, from: 1 / 2 },
    },
    ...SIDES.map(
      ({ side, name }): IAutoMovieGarmentSite => ({
        type: "ledge",
        id: `hem${name}`,
        at: { type: "run", piece: `${side}Front`, run: "hem" },
      }),
    ),
  ];
}
