import type {
  IAutoMovieInteractionEvent,
  IAutoMovieVector3,
} from "@automovie/interface";

import { eventTimeKey } from "./eventTimeKey";

/*
 * The four scripted-cue events one `attachTo` handoff emits: the child is
 * grabbed and attached at `start`, then detached and released at `end`.
 *
 * Every event names the child as both `actor` and `object` and the parent as
 * `target`, carries no contact point or reaction, and records `actionIndex`,
 * the authored action's index, so a reader can trace it back. The grab
 * records the child's velocity as the hand takes it and the release its
 * velocity as the hand lets go, when the caller measured them. Its id is
 * `<kind>:<child>:<parent>:<time>` with the time written by
 * eventTimeKey. Repeated participant pairs in one formatted time bin
 * collide, and participant ids containing colons can make the delimiter join
 * ambiguous; this constructor does not enforce uniqueness. Times are shot-local
 * seconds. coupleObjects calls this once per handoff it bakes; a staged
 * mount emits no events at all.
 * Parameter child: Coupled child node id.
 * Parameter parent: Parent node id whose bone carries the child.
 * Parameter start: Shot-local second the child is grabbed and attached.
 * Parameter end: Shot-local second the child is detached and released.
 * Parameter actionIndex: Index of the authored `attachTo` action.
 * Parameter velocities: The child's world velocity at the grab and at the
 * release, each absent when unmeasured.
 * Returns: Four new events in grab, attach, detach, release order.
 */
export function handoffEvents(
  child: string,
  parent: string,
  start: number,
  end: number,
  actionIndex: number,
  velocities: handoffEvents.IVelocities = {},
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

export namespace handoffEvents {
  /*
   * The carried child's measured world velocities at the two handoff ends.
   */
  export interface IVelocities {
    /*
     * Metres per second as the hand takes the child.
     */
    grab?: IAutoMovieVector3;

    /*
     * Metres per second as the hand lets the child go.
     */
    release?: IAutoMovieVector3;
  }
}

/*
 * The four handoff kinds in emission order, each with the end it fires at.
 */
const HANDOFF_KINDS: ReadonlyArray<
  readonly [IAutoMovieInteractionEvent["kind"], "start" | "end"]
> = [
  ["grab", "start"],
  ["attach", "start"],
  ["detach", "end"],
  ["release", "end"],
];
