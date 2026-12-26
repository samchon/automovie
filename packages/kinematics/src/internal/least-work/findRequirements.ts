import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import type { IFindings } from "./IFindings";
import type { IRequirement } from "./IRequirement";
import { ballRequirements } from "./ballRequirements";
import { couplingRequirements } from "./couplingRequirements";
import { jumpRequirements } from "./jumpRequirements";
import type { keepAnswers } from "./keepAnswers";
import { limitRequirements } from "./limitRequirements";
import { prepareJoints } from "./prepareJoints";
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
  let drafted: IAutoMovieStagedMotion | undefined;
  const draft = (): IAutoMovieStagedMotion => {
    drafted ??= AutoMovieKinematicsMotionWriting.draft({
      staging,
      schedule,
      pieces: props.pieces,
      loose: [],
      events: [],
    }).value;
    return drafted;
  };
  const asked: readonly IRequirement[] = [
    ...staging.bodies.flatMap((_, body: number): IRequirement[] => {
      const joints: ReturnType<typeof prepareJoints> = prepareJoints(props.pieces, body);
      return [
        ...limitRequirements(props, body, time, joints),
        ...ballRequirements(props, body, time, joints),
        ...couplingRequirements(props, body, time, joints),
        ...jumpRequirements(props, body, time),
      ];
    }),
    ...staging.statements.flatMap((
      _,
      number: number,
    ): readonly IRequirement[] => statementRequirements(props, number, draft)),
  ];
  const named: Map<string, number> = new Map();
  return asked.map((one: IRequirement): IFindings => {
    // What asks for the same twice, such as a lock that holds twice, is told apart by its order.
    const own: string = nameOf(one);
    const count: number = named.get(own) ?? 0;
    named.set(own, count + 1);
    const name: string = count === 0 ? own : `${own}#${count}`;
    const window: IAutoMovieMotionInterval = {
      start: Math.max(looked.start, one.interval.start),
      end: Math.min(looked.end, one.interval.end),
    };
    if (window.start > window.end)
      return { violations: [], untested: [] };
    const { whole, part }: ReturnType<typeof keep> = keep("requirements", name, one);
    return whole ?? {
      ...tellFaults(one, window, one.test(window, part)),
      asked: { name, interval: one.interval, anchors: one.anchors },
    };
  });
}

/** Name what a requirement asks, whatever stands before it and at whatever seconds. */
function nameOf({ of, statement, target, part }: IRequirement): string {
  return of.type === "limit"
    ? `${of.body}/${of.part}/${of.field}`
    : `${statement}/${target ?? ""}/${part ?? ""}`;
}
