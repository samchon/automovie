import type { IAutoMovieContourLoft64 } from "@automovie/interface";

import type {
  IAutoMoviePlanContourSlabs64Group,
} from "../../../geometry/curve/IAutoMoviePlanContourSlabs64Group";
import type {
  IAutoMoviePlanContourSlabs64Ring,
} from "../../../geometry/curve/IAutoMoviePlanContourSlabs64Ring";
import type {
  IAutoMoviePreparedContourEvent64,
} from "../../../geometry/curve/IAutoMoviePreparedContourEvent64";

export function explicitContourGroups64(
  interval: IAutoMovieContourLoft64.IInterval,
  a: IAutoMoviePlanContourSlabs64Ring[],
  b: IAutoMoviePlanContourSlabs64Ring[],
  critical: IAutoMoviePreparedContourEvent64[],
  events: readonly IAutoMovieContourLoft64.IEvent[],
): IAutoMoviePlanContourSlabs64Group[] {
  // Index events belonging to this interval once by incident before/after loop IDs.
  const byBefore: Map<number, number[]> = new Map();
  const byAfter: Map<number, number[]> = new Map();
  const orphanEvents: number[] = [];
  const beforeMm: number = interval.beforeMm;
  const afterMm: number = interval.afterMm;
  for (let i: number = 0; i < events.length; ++i) {
    const event: IAutoMovieContourLoft64.IEvent = events[i]!;
    if (event.beforeMm !== beforeMm || event.afterMm !== afterMm) continue;
    const bIds = event.before;
    const aIds = event.after;
    if (bIds.length === 0 && aIds.length === 0) {
      if (critical[i]!.unsupported !== undefined) orphanEvents.push(i);
      continue;
    }
    for (let k: number = 0; k < bIds.length; ++k) {
      const id: number = bIds[k]!;
      let list = byBefore.get(id);
      if (list === undefined) {
        list = [];
        byBefore.set(id, list);
      }
      list.push(i);
    }
    for (let k: number = 0; k < aIds.length; ++k) {
      const id: number = aIds[k]!;
      let list = byAfter.get(id);
      if (list === undefined) {
        list = [];
        byAfter.set(id, list);
      }
      list.push(i);
    }
  }

  const groups: IAutoMoviePlanContourSlabs64Group[] = new Array(
    interval.groups.length + orphanEvents.length,
  );
  for (let gi: number = 0; gi < interval.groups.length; ++gi) {
    const group = interval.groups[gi]!;
    let selected: number[] = [];
    if (byBefore.size > 0 || byAfter.size > 0) {
      let seen: Set<number> | undefined;
      for (let k: number = 0; k < group.before.length; ++k) {
        const hits = byBefore.get(group.before[k]!);
        if (hits === undefined) continue;
        seen ??= new Set();
        for (let hi: number = 0; hi < hits.length; ++hi) seen.add(hits[hi]!);
      }
      for (let k: number = 0; k < group.after.length; ++k) {
        const hits = byAfter.get(group.after[k]!);
        if (hits === undefined) continue;
        seen ??= new Set();
        for (let hi: number = 0; hi < hits.length; ++hi) seen.add(hits[hi]!);
      }
      if (seen !== undefined)
        selected = [...seen].sort((x: number, y: number): number => x - y);
    }
    let reason: string | undefined = group.supported
      ? undefined
      : group.reason!;
    for (let si: number = 0; si < selected.length; ++si) {
      const unsup: string | undefined = critical[selected[si]!]!.unsupported;
      if (unsup !== undefined) {
        reason = unsup;
        break;
      }
    }
    if (reason === undefined) {
      if (selected.length === 0) {
        if (
          group.before.length !== 1 ||
          group.after.length !== 1 ||
          a[group.before[0]!]!.winding !== b[group.after[0]!]!.winding
        )
          reason =
            "Ordinary continuation requires one same-winding loop on each side";
      } else if (selected.length !== 1)
        reason = "Critical clusters require explicit sector topology";
      else {
        const event: IAutoMovieContourLoft64.IEvent = events[selected[0]!]!;
        function same(x: readonly number[], y: readonly number[]): boolean {
          return (
            x.length === y.length &&
            x.every((id: number): boolean => y.includes(id)) &&
            y.every((id: number): boolean => x.includes(id))
          );
        }
        if (
          !event.regular ||
          !same(event.before, group.before) ||
          !same(event.after, group.after)
        )
          reason =
            "Critical incidence is nonregular or differs from the declared group";
        else if (
          event.kind === "saddle"
            ? group.before.length + group.after.length !== 3 ||
              group.before.length === 0 ||
              group.after.length === 0
            : event.terminal === null ||
              group.before.length + group.after.length !== 1 ||
              (event.kind === "minimum"
                ? group.before.length !== 0
                : group.after.length !== 0)
        )
          reason =
            "Critical event requires unsupported sector or terminal topology";
      }
    }
    groups[gi] = {
      a: [...group.before],
      b: [...group.after],
      critical: selected.map(
        (i: number): IAutoMoviePreparedContourEvent64 => critical[i]!,
      ),
      ...(reason === undefined ? {} : { unsupported: reason }),
    };
  }
  // Invalid incidence with no surviving IDs still owns an explicit local
  // diagnostic; it cannot consume or rematch independent declared groups.
  for (let oi: number = 0; oi < orphanEvents.length; ++oi) {
    const i: number = orphanEvents[oi]!;
    const crit = critical[i]!;
    groups[interval.groups.length + oi] = {
      a: [],
      b: [],
      critical: [crit],
      unsupported: crit.unsupported!,
    };
  }
  return groups;
}
