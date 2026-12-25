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
  const groups: IAutoMoviePlanContourSlabs64Group[] = interval.groups.map(
    (
      group: IAutoMovieContourLoft64.IInterval["groups"][number],
    ): IAutoMoviePlanContourSlabs64Group => {
      const selected: number[] = [];
      events.forEach(
        (event: IAutoMovieContourLoft64.IEvent, i: number): void => {
          if (
            event.beforeMm === interval.beforeMm &&
            event.afterMm === interval.afterMm &&
            (event.before.some((id: number): boolean =>
              group.before.includes(id),
            ) ||
              event.after.some((id: number): boolean =>
                group.after.includes(id),
              ))
          )
            selected.push(i);
        },
      );
      let reason: string | undefined = group.supported
        ? undefined
        : group.reason!;
      const invalid: number | undefined = selected.find(
        (i: number): boolean => critical[i].unsupported !== undefined,
      );
      if (invalid !== undefined) reason = critical[invalid].unsupported;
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
      return {
        a: [...group.before],
        b: [...group.after],
        critical: selected.map(
          (i: number): IAutoMoviePreparedContourEvent64 => critical[i]!,
        ),
        ...(reason === undefined ? {} : { unsupported: reason }),
      };
    },
  );
  // Invalid incidence with no surviving IDs still owns an explicit local
  // diagnostic; it cannot consume or rematch independent declared groups.
  for (const [i, event] of events.entries())
    if (
      critical[i].unsupported !== undefined &&
      event.beforeMm === interval.beforeMm &&
      event.afterMm === interval.afterMm &&
      event.before.length + event.after.length === 0
    )
      groups.push({
        a: [],
        b: [],
        critical: [critical[i]],
        unsupported: critical[i].unsupported,
      });
  return groups;
}
