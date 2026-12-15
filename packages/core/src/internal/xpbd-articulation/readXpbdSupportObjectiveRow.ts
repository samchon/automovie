import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import type { AutoMovieCoreXpbdWorld } from "../../physics/solver/AutoMovieCoreXpbdWorld";
import { prepareXpbdSupportObjectiveRow } from "./prepareXpbdSupportObjectiveRow";

/** Read a support row with the objective's pressure body membership. */
export function readXpbdSupportObjectiveRow(
  row: Pick<AutoMovieCoreXpbdArticulation.IRow, "direction" | "moment">,
  point: IAutoMovieVector3,
  body: AutoMovieCoreXpbdBody,
  objective: AutoMovieCoreXpbdWorld.IObjective,
): number[] {
  const bodies: readonly AutoMovieCoreXpbdBody[] | undefined =
    objective.pressure?.bodies;
  const counted: boolean = bodies === undefined || bodies.includes(body);
  return prepareXpbdSupportObjectiveRow(objective)(row, point, counted);
}
