import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
} from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";
import type { IEnvironmentState } from "./IEnvironmentState";

/**
 * Index literal placement and carrier paths once for a retained layout.
 *
 * Of several states of one placement the latest that has come holds, and of equal
 * ones the last. A placement whose states are all still to come is left out.
 *
 * Validate even future states. A placement takes precedence over a carrier with the same path.
 */
export function environmentStates(
  placements: IAutoMovieCompiledEnvironment["placements"],
  ways: IEnvironmentState.IMechanism["ways"],
) {
  type Placement = IAutoMovieCompiledEnvironment["placements"][number];
  type Target = Placement | IEnvironmentState.IMechanism["ways"][number];
  type State = IAutoMovieCompilerEnvironment.IState;
  type Report = (index: number, reason: string) => void;
  interface IEvent {
    readonly from: number;
    readonly row: State;
    first: number;
  }
  interface ITrack {
    readonly events: IEvent[];
    next: number;
  }
  // Retain at most one timeline. Calls can supply mutable declarations, even
  // through a frozen outer list. Only path and time affect the index.
  let timeline: {
    readonly states: readonly State[];
    readonly faults: readonly [number, string][];
    readonly tracks: ITrack[];
  } | undefined;
  const named: IPathTree<string, Target> = { next: new Map() };
  for (const placement of placements)
    pathNode(named, placement.path).value ??= placement;
  for (const way of ways)
    pathNode(named, way.path).value ??= way;
  return { select, placementOf };

  function placementOf(path: readonly string[]): Placement | undefined {
    const target: Target | undefined = pathValue(named, path);
    return target && "model" in target ? target : undefined;
  }

  function select(
    states: readonly State[], at: number,
    report?: Report,
  ): readonly State[] {
    if (timeline?.states === states) {
      const { faults, tracks } = timeline;
      for (const [index, reason] of faults) {
        if (!report) throw new RangeError(reason);
        report(index, reason);
      }
      const active: IEvent[] = [];
      for (const track of tracks) {
        const { events } = track;
        if (events[0]!.from > at) break;
        // Adjacent forward samples inspect only the new event and its successor.
        // For a jump, bracket the winner on the relevant side of the cursor.
        let low = track.next;
        let high = low;
        if (low && events[low - 1]!.from > at) low = 0;
        else if (low < events.length && events[low]!.from <= at) {
          ++low;
          high = low < events.length && events[low]!.from <= at ? events.length : low;
        }
        while (low < high) {
          const middle = Math.floor((low + high) / 2);
          if (events[middle]!.from > at) high = middle;
          else low = middle + 1;
        }
        track.next = low;
        active.push(events[low - 1]!);
      }
      // The first applicable ordinal controls position even if another row wins.
      return active.sort((a, b) => a.first - b.first).map(({ row }) => row);
    }
    let groups = states.length > 1 && Object.isFrozen(states) ? new Map<Target, IEvent[]>() : undefined;
    const faults: [number, string][] = [];
    const held: Map<Target, State> = new Map();
    for (const [index, row] of states.entries()) {
      const { path, from = -Infinity } = row;
      if (groups && (!fixed(states, index) || !Object.isFrozen(row) || !fixed(row, "path") ||
        ("from" in row && !fixed(row, "from")) || !Object.isFrozen(path) ||
        !path.every((_, i) => fixed(path, i)))) groups = undefined;
      const target: Target | undefined = pathValue(named, path);
      if (!target || ("model" in target && target.model === null)) {
        const reason: string = !target
          ? `Unknown placement ${path.join("/")}` : `Placement ${path.join("/")} has no joints`;
        if (!report) throw new RangeError(reason);
        if (groups) faults.push([index, reason]);
        report(index, reason);
        continue;
      }
      if (groups) {
        const event = { from, row, first: index };
        const events = groups.get(target);
        if (events) events.push(event);
        else groups.set(target, [event]);
      }
      if (from > at || from < (held.get(target)?.from ?? -Infinity)) continue;
      held.set(target, row);
    }
    if (groups) {
      const tracks: ITrack[] = [];
      for (const events of groups.values()) {
        // Stable order leaves the last declaration at a tied time last.
        events.sort((a, b) => a.from - b.from);
        let first = states.length;
        let next = 0;
        for (const event of events) {
          first = Math.min(first, event.first);
          event.first = first;
          if (event.from <= at) ++next;
        }
        tracks.push({ events, next });
      }
      tracks.sort((a, b) => a.events[0]!.from - b.events[0]!.from);
      timeline = { states, faults, tracks };
    }
    return [...held.values()];
  }
}

/** Frozen accessors can still change between samples. */
function fixed(value: object, key: PropertyKey): boolean {
  const descriptor = Object.getOwnPropertyDescriptor(value, key);
  return descriptor !== undefined && "value" in descriptor;
}
