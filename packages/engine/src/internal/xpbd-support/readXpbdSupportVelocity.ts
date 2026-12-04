import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import { solveXpbdArticulationResponse } from "../../physics/internal/solveXpbdArticulationResponse";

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
  return AutoMovieEngineVector3.dot(
    row.direction,
    solveXpbdArticulationResponse.pointChange(change, row.point),
  );
}
