import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawingFinish } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";

type Points = readonly (readonly [
  radius: number | readonly [share: number, units: number],
  height: number | readonly [share: number, units: IDetailForm.Length<never>],
  flare?: number,
])[];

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
  const lip = sum<never>(1, bead);
  const side = (across: 0 | 1): Points => rows.map(([at, share]) => [
    across,
    at,
    share,
  ]);
  const points: IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish.ITurned["meridian"], never> = [
    ...side(1),
    // A bead leaves the wall on a slope below its widest place.
    ...(bead === 0 ? [] : [[1, [1, difference<never>(scaled<never>(-1, lip), scaled<never>(3, bead))], 1]] satisfies Points),
    {
      center: [[1, difference<never>(scaled<never>(2, bead), lip)], [1, scaled<never>(-1, lip)]],
      radius: lip,
      from: 0,
      to: 180,
      flare: 1,
    },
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
