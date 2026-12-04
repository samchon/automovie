import { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";

/** A row's spatial impulse about the tree origin. */
export function readXpbdSupportImpulse(
  row: Pick<
    AutoMovieEngineXpbdArticulation.IRow,
    "moment" | "direction" | "point"
  >,
): number[] {
  return row.moment === true
    ? [row.direction.x, row.direction.y, row.direction.z, 0, 0, 0]
    : AutoMovieEngineXpbdArticulation.spatialImpulse(row.point, row.direction);
}
