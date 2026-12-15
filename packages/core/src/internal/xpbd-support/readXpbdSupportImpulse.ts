import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import { readXpbdSpatialImpulse } from "../xpbd-articulation/readXpbdSpatialImpulse";

/** A row's spatial impulse about the tree origin. */
export function readXpbdSupportImpulse(
  row: Pick<
    AutoMovieCoreXpbdArticulation.IRow,
    "moment" | "direction" | "point"
  >,
): number[] {
  return row.moment === true
    ? [row.direction.x, row.direction.y, row.direction.z, 0, 0, 0]
    : readXpbdSpatialImpulse(row.point, row.direction);
}
