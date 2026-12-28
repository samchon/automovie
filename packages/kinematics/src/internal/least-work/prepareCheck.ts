import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { prepareMovementGround } from "../clearance-measuring/prepareMovementGround";
import { isSameStage } from "../staged-motion/isSameStage";
import { prepareTieGround } from "../stated-ties/prepareTieGround";
import type { IPreparedCheck } from "./IPreparedCheck";
import type { IRigRequirement } from "./IRigRequirement";
import { askPlainMeasure } from "./askPlainMeasure";
import { ballRequirements } from "./ballRequirements";
import { couplingRequirements } from "./couplingRequirements";
import { joinBodies } from "./joinBodies";
import { jumpRequirements } from "./jumpRequirements";
import { limitRequirements } from "./limitRequirements";
import { nameRequirements } from "./nameRequirements";
import { prepareGraph } from "./prepareGraph";
import { prepareJumpReasons } from "./prepareJumpReasons";
import { prepareParts } from "./prepareParts";
import { prepareRateAllowance } from "./prepareRateAllowance";
import { statementInterval } from "./statementInterval";
import { statementMoments } from "./statementMoments";

/**
 * List what the rigs ask of every movement of a staging, and when each statement asks.
 *
 * None of it hangs on a movement, so all looks at one staging at the same seconds share it.
 */
export function prepareCheck(
  { staging, schedule, reads }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads">,
  prior?: IPreparedCheck | null,
): IPreparedCheck {
  const time: IAutoMovieMotionInterval = {
    start: schedule.seconds[0]!,
    end: schedule.seconds[1]!,
  };
  const sameStage: boolean =
    prior !== undefined &&
    prior !== null &&
    prior.reads === reads &&
    isSameStage(prior.staging, staging);
  const nameOf: ReturnType<typeof nameRequirements> = nameRequirements();
  const joined: ReturnType<typeof joinBodies> = joinBodies(staging);
  const reasons: ReturnType<typeof prepareJumpReasons> = prepareJumpReasons({
    staging,
    schedule,
  });
  const sharedLimits = {
    allowance: prepareRateAllowance(
      schedule.phases,
      staging.staging.tolerance.time,
    ),
    rateCuts: new Set<number>([
      ...schedule.phases.flatMap(({ interval: { start, end } }) => [start, end]),
      ...schedule.seconds.filter((second) => second < Infinity),
    ]),
  };
  let graph: IPreparedCheck.IGraph | undefined;
  let distances: ReturnType<IPreparedCheck["distances"]> | undefined;
  let held: ReturnType<IPreparedCheck["holders"]> | undefined;
  const holders: IPreparedCheck["holders"] = () => {
    held ??= AutoMovieKinematicsHolderReading.read({ staging, schedule });
    return held;
  };
  return {
    staging,
    schedule,
    reads,
    holders,
    distances: () => {
      distances ??= prepareMovementGround({ staging, schedule });
      return distances;
    },
    parts: prepareParts({ staging, schedule, reads }),
    graph: () => {
      graph ??= prepareGraph({ staging, schedule, reads }, holders);
      return graph;
    },
    rigs: staging.bodies.map((
      _,
      body: number,
    ): readonly IPreparedCheck.IRig[] => {
      const priorRig: readonly IPreparedCheck.IRig[] | undefined = sameStage
        ? prior!.rigs[body]
        : undefined;
      const staticReqs: readonly IRigRequirement[] = priorRig !== undefined
        ? priorRig
            .filter(({ requirement }) => {
              const { of } = requirement;
              return (
                of.type === "limit" &&
                of.field !== "range" &&
                of.field !== "speed" &&
                of.field !== "acceleration" &&
                of.field !== "rangeBy.least" &&
                of.field !== "rangeBy.most" &&
                of.field !== "jump"
              );
            })
            .map(({ requirement }): IRigRequirement => ({
              ...requirement,
              interval: time,
            }))
        : [
            ...ballRequirements({ staging }, body, time),
            ...couplingRequirements({ staging, reads }, body, time),
          ];
      return [
        ...limitRequirements({ staging, schedule }, body, time, sharedLimits),
        ...staticReqs,
        ...jumpRequirements({ staging, schedule }, body, time, joined[body]!, reasons),
      ].map((requirement: IRigRequirement): IPreparedCheck.IRig => ({ name: nameOf(requirement), requirement }));
    }),
    statements: staging.statements.map((
      one: IAutoMovieResolvedStatement,
      number: number,
    ): IPreparedCheck.IStatement | null => {
      const interval: IAutoMovieMotionInterval | null = statementInterval(one, schedule);
      if (interval === null) return null;
      const before = sameStage ? prior!.statements[number] : null;
      return {
        interval,
        bodies: before?.bodies ?? [...new Set(reads.statements[number]!.unknowns.map((
          { body },
        ): number => body))].sort(
          (a: number, b: number): number => a - b,
        ),
        kept: statementMoments(one, reads.statements[number]!).map((
          moment: number,
        ): IAutoMovieMotionInterval =>
          ({ start: schedule.seconds[moment]!, end: schedule.seconds[moment]! })),
        ground: before !== null && before !== undefined ? before.ground : prepareTieGround(staging, number),
        plain: before !== null && before !== undefined ? before.plain : askPlainMeasure(staging.statements, number),
      };
    }),
  };
}
