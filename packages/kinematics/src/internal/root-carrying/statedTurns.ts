import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";

/** The times in which a goal states how the root of a body is turned relative to something that does not go with it. */
export function statedTurns(
  { staging, schedule }: Pick<ITimed, "staging" | "schedule">,
  body: number,
): readonly IAutoMovieMotionInterval[] {
  return staging.statements.flatMap(({ statement, frames }, number) => {
    if (statement.type !== "goal" || statement.aim.type !== "frame") return [];
    const own = frames[1]!;
    if (
      own.type !== "fixed" || own.body !== body || own.link !== 0 || ownersOfFrame(frames[0]!).includes(body)
    )
      return [];
    const { hold } = statement.aim;
    return [hold?.turnX, hold?.turnY, hold?.turnZ].every(
      (one) => one?.type === "open",
    )
      ? []
      : [statementInterval(staging, schedule.seconds, number)];
  });
}
