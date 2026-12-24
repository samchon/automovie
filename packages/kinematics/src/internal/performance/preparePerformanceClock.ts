import type { IAutoMovieMotionMovementGait } from "@automovie/interface";

import type { IEntityClock } from "../movement/IEntityClock";
import { prepareEntityClock } from "../movement/prepareEntityClock";
import { prepareMovementClock } from "../movement/prepareMovementClock";
import type { IClockFacts } from "./IClockFacts";

/** A mounted gait and the cart it draws share the leader's measured time. */
export function preparePerformanceClock(
  source: IEntityClock["source"], facts?: IClockFacts,
): IEntityClock | null {
  if (source.type === "vehicle" && source.guide.type === "leader") {
    const { leader, start, end } = source.guide;
    if (
      leader.type !== "legged" &&
      leader.type !== "entity" &&
      leader.type !== "vehicle"
    )
      return null;
    const route = preparePerformanceClock(leader, facts);
    if (!route) return null;
    const clock = prepareEntityClock({
      type: "entity",
      model: source.model,
      travels: source.travels,
      start: start ?? route.start,
      end: end ?? route.end,
    });
    return clock && route.start <= clock.start && clock.start < clock.end && clock.end <= route.end
      ? { ...clock, source }
      : null;
  }
  const height = source.type === "legged" && source.table.scaling !== "absolute"
    ? facts?.withers?.[preparePerformanceClock.key(source.model)]
    : undefined;
  return prepareMovementClock(source, height);
}

export namespace preparePerformanceClock {
  /** Scope and declaration kind distinguish models with the same local name. */
  export function key(
    model: Pick<IAutoMovieMotionMovementGait["model"], "id" | "target" | "scope">,
  ): string {
    let out = `${model.target.length}:${model.target}:${model.id.length}:${model.id}`;
    if (model.scope) {
      out += ":";
      for (const { type, id } of model.scope)
        out +=
        `|${type.length}:${type}:${id.length}:${id}`;
    }
    return out;
  }
}
