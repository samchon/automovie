import type {
  IAutoMovieResolvedReads,
  IAutoMovieStagingAssumedOpen,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { askedTime } from "./askedTime";
import type { prepareStatementsAt } from "./prepareStatementsAt";

/**
 * Tell where a wish moves joints of a body whose pose no base states, and where its rig does not
 * tell either which of them turn more easily.
 */
export function assumedPose(
  context: IMeasureContext,
  number: number,
  reads: IAutoMovieResolvedReads,
  time: ReturnType<typeof askedTime>,
  statementsAt: ReturnType<typeof prepareStatementsAt>,
): readonly IAutoMovieStagingAssumedOpen[] {
  const { staging } = context;
  const { type } = staging.statements[number]!.statement;
  if (
    (type !== "relation" &&
    type !== "goal" &&
    type !== "path") ||
    typeof time === "string"
  )
    return [];
  let open: boolean = false;
  for (const { body, coordinates } of reads.statements[number]!.may) {
    if (!coordinates.length || statementsAt.hasBase(body, time.interval.start)) continue;
    if (!statementsAt.hasComfort(body)) return [{ type: "costs" }, { type: "pose" }];
    open = true;
  }
  return open ? [{ type: "pose" }] : [];
}
