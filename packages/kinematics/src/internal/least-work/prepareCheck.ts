import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { prepareMovementGround } from "../clearance-measuring/prepareMovementGround";
import { isSameStage } from "../staged-motion/isSameStage";
import { prepareTieGround } from "../stated-ties/prepareTieGround";
import { prepareWeights } from "../tree-sweep/prepareWeights";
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
 *
 * @param given Weighs the links of each rig for whoever asks beside this check.
 */
export function prepareCheck(
  { staging, schedule, reads }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads">,
  prior?: IPreparedCheck | null,
  given?: IPreparedCheck["weigh"],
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
  const weigh: IPreparedCheck["weigh"] = given ??
    (sameStage ? prior!.weigh : prepareWeights());
  const nameOf: ReturnType<typeof nameRequirements> = nameRequirements();
  const joined: ReturnType<typeof joinBodies> = joinBodies(staging);
  const reasons: ReturnType<typeof prepareJumpReasons> = prepareJumpReasons({
    staging,
    schedule,
  });
  // A pure range check needs neither phase allowances nor boundaries for rate faults.
  const prepareRates = () => ({
    allowance: prepareRateAllowance(
      schedule.phases,
      staging.staging.tolerance.time,
    ),
    rateCuts: new Set<number>([
      ...schedule.phases.flatMap(({ interval: { start, end } }) => [start, end]),
      ...schedule.seconds.filter((second) => second < Infinity),
    ]),
  });
  let rates: ReturnType<typeof prepareRates> | undefined;
  const sharedLimits = (): ReturnType<typeof prepareRates> => {
    rates ??= prepareRates();
    return rates;
  };
  let graph: IPreparedCheck.IGraph | undefined;
  let distances: ReturnType<IPreparedCheck["distances"]> | undefined;
  let held: ReturnType<IPreparedCheck["holders"]> | undefined;
  let parts: ReturnType<typeof prepareParts> | undefined;
  const holders: IPreparedCheck["holders"] = () => {
    held ??= AutoMovieKinematicsHolderReading.read({ staging, schedule });
    return held;
  };
  return {
    staging,
    schedule,
    reads,
    weigh,
    holders,
    distances: () => {
      distances ??= prepareMovementGround({ staging, schedule });
      return distances;
    },
    get parts() {
      parts ??= prepareParts({ staging, schedule, reads });
      return parts;
    },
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
            .filter(({ independentOfSchedule }) => independentOfSchedule)
            .map(({ requirement }): IRigRequirement => ({
              ...requirement,
              interval: time,
            }))
        : [
            ...ballRequirements({ staging }, body, time),
            ...couplingRequirements({ staging, reads }, body, time),
          ];
      // Coupled sums and individual coordinates both report a range.
      // Keep the origin of the test instead of inferring it from that field.
      const named = (requirement: IRigRequirement): IPreparedCheck.IRig =>
        ({ name: nameOf(requirement), requirement });
      return [
        ...limitRequirements(staging, body, time, sharedLimits).map(named),
        ...staticReqs.map((requirement): IPreparedCheck.IRig => ({
          name: nameOf(requirement), requirement, independentOfSchedule: true,
        })),
        ...jumpRequirements({ staging, schedule }, body, time, joined[body]!, reasons).map(named),
      ];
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
        ground: before !== null && before !== undefined ? before.ground : prepareTieGround(staging, number, weigh),
        plain: before !== null && before !== undefined ? before.plain : askPlainMeasure(staging.statements, number),
      };
    }),
  };
}
