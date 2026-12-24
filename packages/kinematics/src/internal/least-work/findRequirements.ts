import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFaults } from "./IFaults";
import type { IFinding } from "./IFinding";
import type { IFindings } from "./IFindings";
import type { IRequirement } from "./IRequirement";
import { ballRequirements } from "./ballRequirements";
import { changedWindows } from "./changedWindows";
import { couplingRequirements } from "./couplingRequirements";
import { limitRequirements } from "./limitRequirements";
import { statementRequirements } from "./statementRequirements";

/**
 * Test everything that the joints of the rigs and the statements ask of a movement.
 *
 * Behind a change only what reads it is tested, and only in its seconds.
 */
export function findRequirements(props: AutoMovieKinematicsBaseChecking.IProps): IFindings {
  const { staging, schedule, changed } = props;
  const time: IAutoMovieMotionInterval = { start: schedule.seconds[0]!, end: schedule.seconds[1]! };
  const asked: readonly IRequirement[] = [
    ...staging.bodies.flatMap((_, body: number): IRequirement[] => [
      ...limitRequirements(props, body, time),
      ...ballRequirements(props, body, time),
      ...couplingRequirements(props, body, time),
    ]),
    ...staging.statements.flatMap((_, number: number): readonly IRequirement[] => statementRequirements(props, number)),
  ];

  const violations: IFinding[] = [];
  const holds: AutoMovieKinematicsBaseChecking.IHold[] = [];
  const untested: AutoMovieKinematicsBaseChecking.IUntested[] = [];
  for (const { of, statement, bodies, reads, interval, anchors, test } of asked)
    for (const window of changedWindows(props.interval, interval, reads, changed, anchors)) {
      const { faults, elsewhere = [], missing }: IFaults = test(window);
      for (const { interval: broken, worst, remains, weight } of faults)
        violations.push({ of, statement, bodies: Int32Array.from(bodies), interval: broken, worst, remains, weight, reads });
      if (missing !== null) {
        untested.push({ of, interval: window, missing });
        continue;
      }
      let from: number = window.start;
      const broken: readonly IAutoMovieMotionInterval[] = [...faults.map((one): IAutoMovieMotionInterval => one.interval), ...elsewhere]
        .sort((a: IAutoMovieMotionInterval, b: IAutoMovieMotionInterval): number => a.start - b.start);
      for (const { start, end } of broken) {
        if (start > from) holds.push({ of, interval: { start: from, end: start }, by: "proof" });
        from = Math.max(from, end);
      }
      if (from < window.end || broken.length === 0) holds.push({ of, interval: { start: from, end: window.end }, by: "proof" });
    }
  return { violations, holds, untested };
}
