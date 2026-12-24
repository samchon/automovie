import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFaults } from "./IFaults";
import type { IFinding } from "./IFinding";
import type { IFindings } from "./IFindings";
import type { IRequirement } from "./IRequirement";
import { ballRequirements } from "./ballRequirements";
import { couplingRequirements } from "./couplingRequirements";
import { jumpRequirements } from "./jumpRequirements";
import type { keepAnswers } from "./keepAnswers";
import { limitRequirements } from "./limitRequirements";
import { statementRequirements } from "./statementRequirements";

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
    return keep("requirements", index, one) ?? answer(one, window);
  });
}

/** Test one requirement over a time. */
function answer(
  { of, statement, bodies, reads, test }: IRequirement,
  window: IAutoMovieMotionInterval,
): IFindings {
  const { faults, elsewhere = [], missing, sampled }: IFaults = test(window);
  const by = sampled ? "samples" : "proof";
  const violations: readonly IFinding[] = faults.map(
    (fault): IFinding => ({
      of,
      statement,
      bodies: Int32Array.from(bodies),
      ...fault,
      reads,
    }),
  );
  if (missing !== null)
    return { violations, holds: [], untested: [{ of, interval: window, missing }] };
  const holds: AutoMovieKinematicsBaseChecking.IHold[] = [];
  let from: number = window.start;
  const broken: readonly IAutoMovieMotionInterval[] = [...faults.map((
    one,
  ): IAutoMovieMotionInterval => one.interval), ...elsewhere]
    .sort((a: IAutoMovieMotionInterval, b: IAutoMovieMotionInterval): number => a.start - b.start);
  for (const { start, end } of broken) {
    if (start > from)
      holds.push({ of, interval: { start: from, end: start }, by });
    from = Math.max(from, end);
  }
  if (from < window.end || broken.length === 0)
    holds.push({ of, interval: { start: from, end: window.end }, by });
  return { violations, holds, untested: [] };
}
