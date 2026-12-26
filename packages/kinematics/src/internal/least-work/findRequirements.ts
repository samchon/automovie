import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFindings } from "./IFindings";
import type { IRequirement } from "./IRequirement";
import { ballRequirements } from "./ballRequirements";
import { couplingRequirements } from "./couplingRequirements";
import { jumpRequirements } from "./jumpRequirements";
import type { keepAnswers } from "./keepAnswers";
import { limitRequirements } from "./limitRequirements";
import { statementRequirements } from "./statementRequirements";
import { tellFaults } from "./tellFaults";

/**
 * Test everything that the joints of the rigs and the statements ask of a movement.
 *
 * @param keep Gives the answers of the last look that still stand.
 * @returns One answer for each requirement. Their order does not depend on the movement.
 */
export function findRequirements(
  props: AutoMovieKinematicsBaseChecking.IProps,
  keep: ReturnType<typeof keepAnswers>,
): readonly IFindings[] {
  const { staging, schedule, interval: looked } = props;
  const time: IAutoMovieMotionInterval = {
    start: schedule.seconds[0]!,
    end: schedule.seconds[1]!,
  };
  const asked: readonly IRequirement[] = [
    ...staging.bodies.flatMap((_, body: number): IRequirement[] => [
      ...limitRequirements(props, body, time),
      ...ballRequirements(props, body, time),
      ...couplingRequirements(props, body, time),
      ...jumpRequirements(props, body, time),
    ]),
    ...staging.statements.flatMap((
      _,
      number: number,
    ): readonly IRequirement[] => statementRequirements(props, number)),
  ];
  return asked.map((one: IRequirement, index: number): IFindings => {
    const window: IAutoMovieMotionInterval = {
      start: Math.max(looked.start, one.interval.start),
      end: Math.min(looked.end, one.interval.end),
    };
    if (window.start > window.end)
      return { violations: [], holds: [], untested: [] };
    return keep("requirements", index, one, window) ??
      tellFaults(one, window, one.test(window));
  });
}
