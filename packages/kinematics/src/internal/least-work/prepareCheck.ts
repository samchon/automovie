import type { IAutoMovieMotionInterval, IAutoMovieResolvedStatement } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { prepareTieGround } from "../stated-ties/prepareTieGround";
import type { IPreparedCheck } from "./IPreparedCheck";
import type { IRigRequirement } from "./IRigRequirement";
import { ballRequirements } from "./ballRequirements";
import { couplingRequirements } from "./couplingRequirements";
import { jumpRequirements } from "./jumpRequirements";
import { limitRequirements } from "./limitRequirements";
import { nameRequirements } from "./nameRequirements";
import { prepareGraph } from "./prepareGraph";
import { statementInterval } from "./statementInterval";
import { statementMoments } from "./statementMoments";

/**
 * List what the rigs ask of every movement of a staging, and when each statement asks.
 *
 * None of it hangs on a movement, so all looks at one staging at the same seconds share it.
 */
export function prepareCheck(
  { staging, schedule, reads }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads">,
): IPreparedCheck {
  const time: IAutoMovieMotionInterval = {
    start: schedule.seconds[0]!,
    end: schedule.seconds[1]!,
  };
  const nameOf: ReturnType<typeof nameRequirements> = nameRequirements();
  let graph: IPreparedCheck.IGraph | undefined;
  return {
    staging,
    schedule,
    reads,
    graph: () => {
      graph ??= prepareGraph({ staging, schedule, reads });
      return graph;
    },
    rigs: staging.bodies.map((_, body: number): readonly IPreparedCheck.IRig[] =>
      [
        ...limitRequirements({ staging, schedule }, body, time),
        ...ballRequirements({ staging }, body, time),
        ...couplingRequirements({ staging }, body, time),
        ...jumpRequirements({ staging, schedule }, body, time),
      ].map((requirement: IRigRequirement): IPreparedCheck.IRig => ({ name: nameOf(requirement), requirement }))),
    statements: staging.statements.map((one: IAutoMovieResolvedStatement, number: number): IPreparedCheck.IStatement | null => {
      const interval: IAutoMovieMotionInterval | null = statementInterval(one, schedule);
      if (interval === null) return null;
      return {
        interval,
        bodies: [...new Set(reads.statements[number]!.unknowns.map(({ body }): number => body))].sort(
          (a: number, b: number): number => a - b,
        ),
        kept: statementMoments(one, reads.statements[number]!).map((moment: number): IAutoMovieMotionInterval =>
          ({ start: schedule.seconds[moment]!, end: schedule.seconds[moment]! })),
        ground: prepareTieGround(staging, number),
      };
    }),
  };
}
