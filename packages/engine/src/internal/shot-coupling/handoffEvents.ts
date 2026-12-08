import {
  IAutoMovieInteractionEvent,
  IAutoMovieVector3,
} from "@automovie/interface";

import { eventTimeKey } from "../actor-performance/eventTimeKey";
import { HANDOFF_KINDS } from "./HANDOFF_KINDS";
import type { IHandoffVelocities } from "./IHandoffVelocities";

/**
 * The four scripted-cue events one `attachTo` handoff emits: the child is
 * grabbed and attached at `start`, then detached and released at `end`.
 *
 * Every event names the child as both `actor` and `object` and the parent as
 * `target`, carries no contact point or reaction, and records `actionIndex`,
 * the authored action's index, so a reader can trace it back. Its id is
 * `<kind>:<child>:<parent>:<time>` with the time written by
 * {@link eventTimeKey}. Repeated participant pairs in one formatted time bin
 * collide, and participant ids containing colons can make the delimiter join
 * ambiguous; this constructor does not enforce uniqueness. Times are
 * shot-local seconds. {@link coupleObjects} calls this once per handoff it
 * bakes; a staged mount emits no events at all.
 *
 * @param child Coupled child node id.
 * @param parent Parent node id whose bone carries the child.
 * @param start Shot-local second the child is grabbed and attached.
 * @param end Shot-local second the child is detached and released.
 * @param actionIndex Index of the authored `attachTo` action.
 * @param velocities The child's world velocity at the grab and at the
 *   release, each absent when unmeasured. Defaults to neither.
 * @returns Four new events in grab, attach, detach, release order.
 */
export function handoffEvents(
  child: string,
  parent: string,
  start: number,
  end: number,
  actionIndex: number,
  velocities: IHandoffVelocities = {},
): IAutoMovieInteractionEvent[] {
  return HANDOFF_KINDS.map(
    ([kind, at]: readonly [
      IAutoMovieInteractionEvent["kind"],
      "start" | "end",
    ]): IAutoMovieInteractionEvent => {
      const time: number = at === "start" ? start : end;
      const velocity: IAutoMovieVector3 | undefined =
        kind === "grab"
          ? velocities.grab
          : kind === "release"
            ? velocities.release
            : undefined;
      return {
        id: `${kind}:${child}:${parent}:${eventTimeKey(time)}`,
        kind,
        source: "scriptedCue",
        time,
        actor: child,
        target: parent,
        object: child,
        point: null,
        actionIndex,
        reaction: null,
        ...(velocity === undefined ? {} : { velocity }),
      };
    },
  );
}
