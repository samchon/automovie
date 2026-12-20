import { AutoMovieGeometryLoftRelief } from "@automovie/geometry";
import type {
  IAutoMovieHumanTrunkTape,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanResultFailure } from "../../result/humanResultFailure";
import { humanResultReason } from "../../result/humanResultReason";

/**
 * A level cut's points moved by their part's reliefs: each height along its
 * direction at the point's own station and phase. Only level directions keep a
 * point in its cut's plane.
 *
 * @param records The cut of the base part, world `[x, z]` with chart places.
 * @param reliefs The part's reliefs.
 * @returns The moved cut, or the first unavailable or tilted direction.
 */
export function humanTrunkLegsMoved(
  records: IAutoMovieHumanTrunkTape.ParentRecords,
  reliefs: readonly IAutoMovieLoftRelief[],
): IAutoMovieHumanTrunkTape.ParentRecords {
  if (!records.success || reliefs.length === 0) return records;
  const out: IAutoMovieHumanTrunkTape.IParentRecordsItem[] = [];
  for (const row of records.value) {
    let [x, z]: [number, number] = row.point;
    for (const relief of reliefs) {
      const height: number =
        AutoMovieGeometryLoftRelief.height(relief, row.station, row.phase)[0];
      if (height === 0) continue;
      const along: ReturnType<typeof AutoMovieGeometryLoftRelief.along> =
        AutoMovieGeometryLoftRelief.along(relief, row.station, row.phase);
      if (!along.success)
        return humanResultFailure(
          `${relief.name}: ${humanResultReason(along)}`,
          "$input.reliefs", row, "an available relief direction", "construction",
        );
      if (along.value[1] !== 0)
        return humanResultFailure(
          `${relief.name}: a direction off the level moves the cut's point out of its plane.`,
          "$input.reliefs", along.value, "a level relief direction", "construction",
        );
      x += height * along.value[0];
      z += height * along.value[2];
    }
    out.push({ ...row, point: [x, z] });
  }
  return { success: true, value: out };
}
