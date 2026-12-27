import type {
  IAutoMovieResolvedReads,
  IAutoMovieStagingAssumedOpen,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { findComforts } from "../motion-measuring/findComforts";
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
  const based: ReadonlySet<number> = new Set(
    statementsAt(time.interval.start).filter((one) => one.resolved.statement.type === "base").map(
      (one) => one.resolved.bodies[0]!,
    ),
  );
  const open: readonly number[] = reads.statements[number]!.may.filter((
    { body, coordinates },
  ) => coordinates.length > 0 && !based.has(body)).map(
    ({ body }) => body,
  );
  return [
    ...(open.some((body) => typeof findComforts(staging.bodies[body]!, null) === "string") ? [{ type: "costs" } as const] : []),
    ...(open.length > 0 ? [{ type: "pose" } as const] : []),
  ];
}
