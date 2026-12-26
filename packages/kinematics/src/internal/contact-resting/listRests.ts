import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IRest } from "../leg-solving/IRest";
import { addressKey } from "../staging-reading/addressKey";

/**
 * List where the contacts of a movement have come to rest and to which of the turns at which their sites
 * fit, so that a later leg keeps them there.
 *
 * @param read The staging as it was read.
 * @param settled The same one with the places that its steps have chosen.
 * @returns What was chosen for each such relation, by `addressKey`.
 */
export function listRests(
  read: IAutoMovieResolvedStaging,
  settled: IAutoMovieResolvedStaging,
): ReadonlyMap<string, IRest> {
  return new Map(
    read.statements.flatMap((
      { address, statement, frames },
      number,
    ): readonly (readonly [string, IRest])[] => {
      const { statement: chosen, frames: after, rests } = settled.statements[number]!;
      if (statement.type !== "relation" || chosen.type !== "relation")
        return [];
      const rested = Reading.DIRECTION_NAMES.filter((name) => statement.hold?.[name]?.type === "rested");
      const values: Float64Array = Float64Array.from(Reading.DIRECTION_NAMES, (name) => {
        const place: number | null = (name === "x" ? rests?.[0] : name === "z" ? rests?.[1] : null) ?? null;
        if (place !== null) return place;
        const direction = chosen.hold?.[name];
        // A value that changes over the time is stated, so no rest has chosen it.
        return direction?.type === "held" && typeof direction.value === "number" ? direction.value : Number.NaN;
      });
      const isChosen: boolean = rested.length > 0 && rested.every((name) => !Number.isNaN(values[Reading.DIRECTION_NAMES.indexOf(name)]!));
      const turned: IRest["turned"] = [turnedOf(frames[0]!, after[0]!), turnedOf(frames[1]!, after[1]!)];
      return isChosen || turned[0] !== null || turned[1] !== null ? [[addressKey(address), { values: isChosen ? values : null, turned }]] : [];
    }),
  );
}

/** The place of a frame of a site that was turned, or `null` for any other one. */
function turnedOf(
  before: IAutoMovieResolvedFrame,
  after: IAutoMovieResolvedFrame,
): IAutoMovieRigidTransform | null {
  if (
    before.type === "derived" ||
    after.type === "derived" ||
    before.site === -1 ||
    before.site !== after.site
  )
    return null;
  return before.transform === after.transform ? null : after.transform;
}
