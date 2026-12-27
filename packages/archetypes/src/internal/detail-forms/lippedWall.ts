import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { IDetailForm } from "./IDetailForm";

type Points = readonly (readonly [
  radius: number | readonly [share: number, units: number],
  height: number | readonly [share: number, units: number],
  flare?: number,
])[];

/** What an eighth of a turn leaves of its radius toward either side. */
const CUT: number = 1 - Math.SQRT1_2;

/**
 * The named tubes of a model as walls with a rounded lip, each between its own two ends.
 *
 * @param shape How each wall leaves its straight flare: shares of the height from the foot up,
 *   each with its share of the way from the foot's radius to the rim's. And how far its lip
 *   rolls out, a share of the wall's thickness.
 */
export function lippedWall<Id extends string, D extends string>(
  { parts }: Pick<IAutoMovieModelDeclaration<Id, D>, "parts">,
  names: RegExp,
  { rows = [[0, 0]], bead = 0 }: Readonly<{
    rows?: readonly (readonly [at: number, share: number])[];
    bead?: number;
  }> = {},
): AutoMovieArchetypeDetail.ISelection<D>["drawings"] {
  const form = lipped(rows, bead);
  return parts.flatMap(({ id, shape }) =>
    shape.type === "tube" && names.test(id) ? [{ part: id, form }] : [],
  );
}

/** The lip is half a circle as thick as the wall and its bead. The wall is two units thick. */
function lipped(
  rows: readonly (readonly [at: number, share: number])[],
  bead: number,
): IDetailForm.Dress {
  const lip: number = 1 + bead;
  const side = (across: 0 | 1): Points => rows.map(([at, share]) => [
    across,
    at,
    share,
  ]);
  const points: Points = [
    ...side(1),
    // A bead leaves the wall on a slope below its widest place.
    ...(bead === 0 ? [] : [[1, [1, -lip - 3 * bead], 1]] satisfies Points),
    [[1, 2 * bead], [1, -lip], 1],
    [[1, 2 * bead - CUT * lip], [1, -CUT * lip], 1],
    [[1, 2 * bead - lip], 1, 1],
    [[0, CUT * lip], [1, -CUT * lip], 1],
    [0, [1, -lip], 1],
    ...[...side(0)].reverse(),
  ];
  return {
    type: "finish",
    unit: "wall",
    bodies: [
      {
        form: { type: "turned", wall: true, meridian: [...points, points[0]!] },
      },
    ],
  };
}
