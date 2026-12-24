import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import type { ILeadBorder } from "./ILeadBorder";
import { rowPlane } from "./rowPlane";
import { sourceFollower } from "./sourceFollower";

/** A coordinate less one column of a table over another coordinate. */
export function sourceRows(
  context: IMeasureContext,
  number: number,
  follower: number,
  leader: number,
  rows: Float64Array,
  width: number,
  column: number,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const borders: readonly ILeadBorder[] = Array.from(
    { length: rows.length / width },
    (_, row) => ({ weights: [1], value: rows[width * row]! }),
  );
  return sourceFollower(
    context,
    number,
    follower,
    [leader],
    borders,
    ([value]) => rowPlane(rows, width, column, value!),
    interval,
  );
}
