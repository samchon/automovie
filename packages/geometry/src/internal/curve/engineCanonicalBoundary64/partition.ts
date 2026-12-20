import type { IAutoMovieCanonicalBoundary64 } from "@automovie/interface";

import { AutoMovieGeometryText } from "../../../text/AutoMovieGeometryText";
import type { IPartitionEvent } from "./IPartitionEvent";
import { admitBoundaryInterval } from "./admitBoundaryInterval";

export function partition(
  uses: IAutoMovieCanonicalBoundary64.IPartitionUses,
): IAutoMovieCanonicalBoundary64.IPartitionResult {
  const ids: Set<string> = new Set(),
    groups: Map<string, Map<number, IPartitionEvent>> = new Map();
  for (const use of uses) {
    admitBoundaryInterval(use.start, use.end);
    if (use.id.length === 0 || use.authority.length === 0)
      throw new Error("Boundary uses require nonempty IDs and authorities");
    if (ids.has(use.id)) throw new Error("Boundary uses require unique IDs");
    ids.add(use.id);
    const events: Map<number, IPartitionEvent> =
      groups.get(use.authority) ?? new Map();
    groups.set(use.authority, events);
    const lo: number = Math.min(use.start, use.end),
      hi: number = Math.max(use.start, use.end);
    for (const value of [lo, hi])
      if (!events.has(value)) events.set(value, { add: [], remove: [] });
    events.get(lo)!.add.push({
      id: use.id,
      walk: use.end > use.start ? use.walk : use.walk === 1 ? -1 : 1,
    });
    events.get(hi)!.remove.push(use.id);
  }
  const atoms: IAutoMovieCanonicalBoundary64.IPartitionResult["atoms"] = [],
    diagnostics: string[] = [];
  for (const authority of [...groups.keys()].sort(
    AutoMovieGeometryText.compareCodeUnits,
  )) {
    const events: Map<number, IPartitionEvent> = groups.get(authority)!,
      endpoints: number[] = [...events.keys()].sort(
        (a: number, b: number): number => (a < b ? -1 : a > b ? 1 : 0),
      ),
      active: Map<string, 1 | -1> = new Map();
    for (let i: number = 0; i + 1 < endpoints.length; i++) {
      const start: number = endpoints[i]!,
        end: number = endpoints[i + 1]!,
        event: IPartitionEvent = events.get(start)!;
      for (const id of event.remove) active.delete(id);
      for (const use of event.add) active.set(use.id, use.walk);
      const members: string[] = [...active.keys()].sort(
        AutoMovieGeometryText.compareCodeUnits,
      ),
        walks: (1 | -1)[] = members.map(
          (id: string): 1 | -1 => active.get(id)!,
        );
      atoms.push({ authority, start, end, uses: members, walks });
      if (!members.length)
        diagnostics.push(
          `Uncovered boundary atom ${JSON.stringify(authority)} [${start},${end}]`,
        );
      else if (members.length > 2)
        diagnostics.push(
          `Overfull declared boundary atom ${JSON.stringify(authority)} [${start},${end}]: ${members.length} uses`,
        );
      else if (members.length === 2 && walks[0] === walks[1])
        diagnostics.push(
          `Equal directed walks on boundary atom ${JSON.stringify(authority)} [${start},${end}]`,
        );
    }
  }
  return { atoms, diagnostics };
}
