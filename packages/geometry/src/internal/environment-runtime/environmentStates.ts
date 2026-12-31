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
    readonly track: ITrack;
    first: number;
  }
  interface ITrack {
    readonly events: IEvent[];
    winner: IEvent | undefined;
  }
  interface ITimeline {
    readonly states: readonly State[];
    readonly paths: ReadonlySet<string> | undefined;
    readonly faults: readonly [number, string][];
    readonly tracks: readonly ITrack[];
    readonly events: IEvent[];
    readonly active: ITrack[];
    readonly ordered: boolean;
    next: number;
    start: number;
    end: number;
    selected: readonly State[];
  }
  const named: IPathTree<string, Target> = { next: new Map() };
  for (const placement of placements)
    pathNode(named, placement.path).value ??= placement;
  for (const way of ways)
    pathNode(named, way.path).value ??= way;
  return { select: prepare(), prepare, placementOf };

  /** A reader owns its cursor and one history. The immutable layout owns the path tree. */
  function prepare() {
    let timeline: ITimeline | undefined;
    return (states: readonly State[], at: number, report?: Report, paths?: ReadonlySet<string>): readonly State[] => {
      if (timeline?.states === states && timeline.paths === paths)
        return sample(timeline, at, report);
      const result = bind(states, at, report, paths);
      timeline = result.timeline;
      return result.selected;
    };
  }

  function placementOf(path: readonly string[]): Placement | undefined {
    const target: Target | undefined = pathValue(named, path);
    return target && "model" in target ? target : undefined;
  }

  function sample(current: ITimeline, at: number, report?: Report): readonly State[] {
    const { states, faults, tracks, events, active } = current;
    for (const [index, reason] of faults) {
      if (!report) throw new RangeError(reason);
      report(index, reason);
    }
    if (current.start <= at && at < current.end) return current.selected;
    // A single sample and all seeks in the same interval need no sorting.
    if (current.next < 0) {
      // Stable sorting preserves the last declared winner at each tied start.
      if (!current.ordered)
        events.sort((a, b) => a.from === b.from ? 0 : a.from < b.from ? -1 : 1);
      for (const event of events) {
        const history = event.track.events;
        event.first = Math.min(event.first, history.at(-1)?.first ?? states.length);
        history.push(event);
      }
    }
    let reorder: boolean = false;
    // A forward stream touches only crossed events. Seek each history
    // directly on reversal or when more events than targets were skipped.
    const limit: number = current.next + tracks.length;
    if (current.next < 0 || at < current.start || (limit < events.length && events[limit]!.from <= at)) {
      current.next = after(events, at);
      active.length = 0;
      for (const track of tracks) {
        track.winner = track.events[after(track.events, at) - 1];
        if (track.winner) active.push(track);
      }
      reorder = true;
    } else {
      while (current.next < events.length && events[current.next]!.from <= at) {
        const event = events[current.next++]!;
        const track = event.track;
        if (!track.winner) active.push(track);
        if (track.winner?.first !== event.first) reorder = true;
        track.winner = event;
      }
    }
    // Only the earliest applicable declaration controls output order.
    if (reorder) active.sort((a, b) => a.winner!.first - b.winner!.first);
    current.start = events[current.next - 1]?.from ?? -Infinity;
    current.end = events[current.next]?.from ?? Infinity;
    current.selected = Object.freeze(active.map(({ winner }) => winner!.row));
    return current.selected;
  }

  function bind(
    states: readonly State[], at: number, report?: Report, paths?: ReadonlySet<string>,
  ): { selected: readonly State[]; timeline?: ITimeline } {
    // A frozen list can still contain mutable rows, paths or accessors.
    let groups = states.length > 0 && Object.isFrozen(states)
      ? new Map<Target, ITrack>() : undefined;
    const events: IEvent[] = [];
    let ordered = true;
    const faults: [number, string][] = [];
    const held: Map<Target, State> = new Map();
    let start: number = -Infinity;
    let end: number = Infinity;
    for (const [index, row] of states.entries()) {
      const { path, from = -Infinity } = row;
      if (groups && (!fixed(states, index) || !Object.isFrozen(row) || !fixed(row, "path") ||
        ("from" in row && !fixed(row, "from")) || !Object.isFrozen(path) ||
        !path.every((_, i) => fixed(path, i)))) groups = undefined;
      const target: Target | undefined = pathValue(named, path);
      if (!target || ("model" in target && target.model === null) || (paths && !paths.has(JSON.stringify(path)))) {
        const reason: string = !target
          ? `Unknown placement ${path.join("/")}`
          : "model" in target && target.model === null ? `Placement ${path.join("/")} has no joints`
          : "Select this placement before reading its pose.";
        if (!report) throw new RangeError(reason);
        if (groups) faults.push([index, reason]);
        report(index, reason);
        continue;
      }
      if (groups) {
        if (from <= at) start = Math.max(start, from);
        else end = Math.min(end, from);
        let track = groups.get(target);
        if (!track) groups.set(target, track = { events: [], winner: undefined });
        if (ordered && events.length && events[events.length - 1]!.from > from) ordered = false;
        events.push({ from, row, first: index, track });
      }
      if (from > at || from < (held.get(target)?.from ?? -Infinity)) continue;
      held.set(target, row);
    }
    const selected: State[] = [...held.values()];
    if (!groups) return { selected };
    const timeline: ITimeline = {
      states, paths, faults, start, end, next: -1, selected: Object.freeze(selected),
      tracks: [...groups.values()], events, ordered, active: [],
    };
    return { selected, timeline };
  }

  function after(events: readonly IEvent[], at: number): number {
    let low: number = 0;
    let high: number = events.length;
    while (low < high) {
      const middle: number = Math.floor((low + high) / 2);
      if (events[middle]!.from > at) high = middle;
      else low = middle + 1;
    }
    return low;
  }
}

/** Frozen accessors can still change between samples. */
function fixed(value: object, key: PropertyKey): boolean {
  const descriptor = Object.getOwnPropertyDescriptor(value, key);
  return descriptor !== undefined && "value" in descriptor;
}
