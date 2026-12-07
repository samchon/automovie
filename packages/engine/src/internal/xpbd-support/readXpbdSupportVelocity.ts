import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { readXpbdArticulationPointChange } from "../xpbd-articulation/readXpbdArticulationPointChange";

/** The component of a spatial response that the row measures. */
export function readXpbdSupportVelocity(
  row: Pick<
    AutoMovieEngineXpbdArticulation.IRow,
    "state" | "moment" | "direction" | "point"
  >,
  response: AutoMovieEngineXpbdArticulation.IResponse,
): number {
  const change: number[] = response.change[row.state]!;
  if (row.moment === true)
    return (
      row.direction.x * change[0]! +
      row.direction.y * change[1]! +
      row.direction.z * change[2]!
    );
  return dotVector3(
    row.direction,
    readXpbdArticulationPointChange(change, row.point),
  );
}
