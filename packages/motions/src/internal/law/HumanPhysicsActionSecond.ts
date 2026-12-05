import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
} from "@automovie/interface";
import { HumanPhysicsInvalid } from "./HumanPhysicsInvalid";
import type { Bound as HumanPhysicsActionSecondBound } from "./human-physics-action-second/Bound";
import { instant as humanPhysicsInstant } from "./human-physics/instant";
import type { ITiming as IHumanPhysicsTiming } from "./human-physics/ITiming";

/**
 * Resolve a bound or request its local clock's named events.
 */
export function HumanPhysicsActionSecond(
  bound: IAutoMovieMotionHumanBalance.IBound,
  field: string,
  offset: number,
  timing: Timing,
  resolve: IAutoMovieMotionHumanActionContext.Instant | undefined,
): HumanPhysicsActionSecondBound {
  const index: number = bound.index ?? 0;
  const delay: number = bound.offset ?? 0;
  if (index < 0)
    throw HumanPhysicsInvalid(
      field,
      index,
      "name a nonnegative integer event occurrence",
    );
  if (bound.of !== undefined) {
    if (resolve === undefined)
      throw HumanPhysicsInvalid(
        field,
        bound.of,
        "resolve that anchor in a performance",
      );
    return {
      kind: "second",
      value: resolve(humanPhysicsInstant(bound, bound.of)) - offset,
    };
  }
  if (index === 0 && bound.event === "start")
    return { kind: "second", value: delay };
  if (index === 0 && bound.event === "end")
    return { kind: "second", value: timing.end + delay };
  return {
    kind: "events",
    read: (events: readonly IAutoMovieMotionEvent[]): number => {
      let occurrence: number = 0;
      for (const event of events)
        if (event.name === bound.event && occurrence++ === index)
          return event.time + delay;
      throw HumanPhysicsInvalid(
        field,
        bound.event,
        "name an event and occurrence in the action's plan",
      );
    },
  };
}

/**
 * The action clock's numeric extent.
 */
type Timing = Pick<IHumanPhysicsTiming, "end">;
