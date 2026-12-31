import type {
  IAutoMovieModelForming,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { formingTarget } from "./formingTarget";

/**
 * State the channels that carry each formed part through its shapes.
 *
 * Each shape has one channel, 1 at its own row and 0 from the next row on to either side.
 * So two of them share every value between two rows, and a point goes straight.
 */
export function modelFormings(
  formings: readonly IAutoMovieModelForming[],
): Required<Pick<IAutoMovieModelProducts.IStatedRig, "channels" | "couplings">> {
  const shapes = formings.flatMap(({ id, by, rows }) =>
    rows.flatMap(({ shape }, k) =>
      shape ? [{ id: formingTarget(id, k), by, rows, k }] : [],
    ),
  );
  return {
    channels: shapes.map(({ id }) => ({
      id,
      unit: "share",
      range: { least: 0, most: 1 },
      rest: 0,
    })),
    couplings: shapes.map(({ id, by, rows, k }) => ({
      type: "table",
      id: `${id}#follows`,
      leader: by,
      follower: { of: id },
      // Outside its neighbours a target is zero. Retain the domain ends
      // so a pose anywhere in the declared range has a table interval.
      rows: [
        ...(k > 1 ? [{ leader: rows[0]!.at, follower: 0 }] : []),
        ...(k > 0 ? [{ leader: rows[k - 1]!.at, follower: 0 }] : []),
        { leader: rows[k]!.at, follower: 1 },
        ...(k + 1 < rows.length ? [{ leader: rows[k + 1]!.at, follower: 0 }] : []),
        ...(k + 2 < rows.length ? [{ leader: rows.at(-1)!.at, follower: 0 }] : []),
      ],
    })),
  };
}
