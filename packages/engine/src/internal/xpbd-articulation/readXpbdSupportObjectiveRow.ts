import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { prepareXpbdSupportObjectiveRow } from "./prepareXpbdSupportObjectiveRow";

/** Read a support row with the objective's pressure body membership. */
export function readXpbdSupportObjectiveRow(
  row: Pick<AutoMovieEngineXpbdArticulation.IRow, "direction" | "moment">,
  point: IAutoMovieVector3,
  body: AutoMovieEngineXpbdBody,
  objective: AutoMovieEngineXpbdWorld.IObjective,
): number[] {
  const bodies: readonly AutoMovieEngineXpbdBody[] | undefined =
    objective.pressure?.bodies;
  const counted: boolean = bodies === undefined || bodies.includes(body);
  return prepareXpbdSupportObjectiveRow(objective)(row, point, counted);
}
