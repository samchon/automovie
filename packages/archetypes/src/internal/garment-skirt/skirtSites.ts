import type { IAutoMovieGarmentSite } from "@automovie/interface";

/** The halves of the front panel, whose hem runs from the right to the left. */
const SIDES = [
  { name: "Left", hem: { from: 1 / 2, to: 1 } },
  { name: "Right", hem: { from: 0, to: 1 / 2 } },
] as const;

/**
 * The places hands touch on a skirt besides its pockets: `waistbandFront` beside the centre
 * front, and `hemLeft` and `hemRight` on the front's hem.
 */
export function skirtSites(attached: boolean = false): readonly IAutoMovieGarmentSite[] {
  return [
    // The waist beside the centre is a run of its own where a dart splits it.
    ...(attached
      ? []
      : [true, false].map(
          (positive): IAutoMovieGarmentSite => ({
            type: "ledge",
            id: "waistbandFront",
            when: { figure: "front.left.intake", positive },
            at: {
              type: "run",
              piece: "front",
              run: positive ? "waist.left.in" : "waist.left",
              from: 1 / 2,
            },
          }),
        )),
    ...SIDES.map(
      ({ name, hem }): IAutoMovieGarmentSite => ({
        type: "ledge",
        id: `hem${name}`,
        at: { type: "run", piece: "front", run: "hem", ...hem },
      }),
    ),
  ];
}
