import type { IAutoMovieGarmentSite } from "@automovie/interface";

import type { ISkirtDraft } from "./ISkirtDraft";

/**
 * The halves of the front panel, whose hem runs from the right to the left, and
 * which way each half's cloth lies in its own chart.
 */
const SIDES = [
  { side: "left", name: "Left", hem: { from: 1 / 2, to: 1 }, plus: "front" },
  { side: "right", name: "Right", hem: { from: 0, to: 1 / 2 }, plus: "back" },
] as const;

/**
 * The places hands touch on a skirt: `waistbandFront` beside the centre front,
 * `hemLeft` and `hemRight` on the front's hem, and the mouths of its pockets,
 * named as those of trousers.
 */
export function skirtSites(
  pockets: ISkirtDraft["pockets"],
): readonly IAutoMovieGarmentSite[] {
  // A mouth keeps its bag to the left, so it runs the other way on the half of
  // the chart with negative `X`.
  const mouth = (
    face: "front" | "back",
    plus: "front" | "back",
    points: readonly [string, string],
  ): readonly string[] => (face === plus ? points : [...points].reverse());
  return [
    // The waist beside the centre is a run of its own where a dart splits it.
    ...[true, false].map(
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
    ),
    ...SIDES.flatMap(({ side, name, hem, plus }): IAutoMovieGarmentSite[] => [
      {
        type: "ledge",
        id: `hem${name}`,
        at: { type: "run", piece: "front", run: "hem", ...hem },
      },
      ...(pockets?.front === undefined
        ? []
        : [
            {
              type: "socket",
              id: `pocketFront${name}`,
              depth: pockets.front,
              at: {
                type: "line",
                piece: "front",
                points: mouth("front", plus, [
                  `${side}.seat`,
                  `${side}.pocketTop`,
                ]),
              },
            } as const,
          ]),
      ...(pockets?.back === undefined
        ? []
        : [
            {
              type: "socket",
              id: `pocketBack${name}`,
              depth: pockets.back,
              at: {
                type: "line",
                piece: "back",
                points: mouth("back", plus, [
                  `${side}.pocketOuter`,
                  `${side}.pocketInner`,
                ]),
              },
            } as const,
          ]),
    ]),
  ];
}
