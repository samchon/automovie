import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { flightVelocityFromPush } from "../../flight/flightVelocityFromPush";
import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { IStagedFlight } from "./IStagedFlight";

/**
 * Solve the release before preparing the push. The admitted push owns its
 * contacts and warnings through composition, including on a refused flight.
 * Only a new measured duration requires a second clock.
 */
export function compileStagedFlight<P extends object, Instant extends string>(
  plan: IStagedFlight<P, Instant>,
): (
  context: IAutoMovieMotionHumanActionContext<P>,
) => ReturnType<IAutoMovieMotionHumanFlight.IPreparedTakeoff["compose"]> {
  return (
    context: IAutoMovieMotionHumanActionContext<P>,
  ): ReturnType<IAutoMovieMotionHumanFlight.IPreparedTakeoff["compose"]> => {
    const solved: ReturnType<typeof plan.solve> = plan.solve(context);
    if (!solved.success) return solved;
    const initial: ReturnType<typeof plan.sequence> = plan.sequence(
      context,
      solved.value.duration,
    );
    if (!initial.success) return withContactWarnings(initial, solved);
    const phases: IAutoMovieMotionHumanPhases<Instant> = initial.value;
    const release: number = phases.time(plan.release);
    const propelled: ReturnType<typeof flightVelocityFromPush> = flightVelocityFromPush(
      solved.value,
      release,
    );
    if (!propelled.success)
      return withContactWarnings(propelled, solved, initial);
    const push: ReturnType<typeof plan.push> = plan.push(
      context,
      phases,
      propelled.value,
    );
    if (!push.success)
      return withContactWarnings(push, solved, initial, propelled);
    const { launched, velocity }: ReturnType<NonNullable<typeof plan.refine>> =
      plan.refine?.(context, phases, release, solved.value, propelled.value, push.value) ??
      { launched: push.value, velocity: propelled.value };
    const flight: ReturnType<typeof plan.fly> = plan.fly(
      extendHumanAuthoringContext(context, [launched.part]),
      phases,
      velocity,
      release,
      context,
    );
    if (!flight.success)
      return withContactWarnings(launched.compose({ phases, parts: [flight] }), solved, initial, propelled);
    const parts: IAutoMovieMotionHumanAuthoring.IPartOutcome[] = [];
    let final: IAutoMovieMotionHumanPhases<Instant> = phases;
    if ("measure" in flight.value) {
      const { measure, part }: typeof flight.value = flight.value;
      parts.push({ ...flight, value: part });
      if (measure.duration !== solved.value.duration) {
        const clock: ReturnType<typeof plan.sequence> = plan.sequence(
          context,
          measure.duration,
        );
        if (clock.success) final = clock.value;
        else parts.push(clock);
      }
    } else parts.push({ ...flight, value: flight.value });
    return withContactWarnings(
      launched.compose({ phases: final, parts, decisive: plan.decisive }),
      solved,
      initial,
      propelled,
    );
  };
}
