import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanInput,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IPhaseRequest } from "../performance/IPhaseRequest";
import type { IExpandedCycle } from "./IExpandedCycle";
import { cycleClock } from "./cycleClock";
import { cyclePart } from "./cyclePart";

export function expandCycle(
  sequence: IPhaseRequest["sequence"],
  parts: readonly IHumanAction.Part[],
  cycle: NonNullable<NonNullable<Context.IData<IAutoMovieMotionHumanInput>["binding"]>["cycle"]>,
): IAutoMovieResult<IExpandedCycle, Registry.IRelative<string>, null> {
  const clock: ReturnType<typeof cycleClock> = cycleClock(sequence, cycle);
  if (!clock.success) return clock;
  const errors: Registry.IRelative<string>[] = [];
  const expanded: IHumanAction.Part[] = parts.flatMap((part, index) =>
    cyclePart(clock.value, part, index, errors),
  );
  return errors.length
    ? { success: false, value: null, errors }
    : {
        success: true,
        value: { sequence: clock.value.sequence, parts: expanded },
      };
}
