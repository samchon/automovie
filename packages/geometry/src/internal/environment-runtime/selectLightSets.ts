import type { IAutoMovieEnvironmentLightSet } from "@automovie/interface";

import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";

/** Select only emitters of this layout, before appending its children. */
export function selectLightSets(
  source: IEnvironmentInput["source"],
  sets: IEnvironmentState["sets"],
  entries: ReadonlyMap<string, IAutoMovieEnvironmentLightSet.IEmitter>,
  report: (fault: EnvironmentFault) => void,
  name: (id: string) => string = (id) => id,
): void {
  const seen = new Set<string>();
  for (const [index, set] of (source.lightSets ?? []).entries()) {
    const at = ["lightSets", index];
    const members = new Set(set.entries);
    const id: string = name(set.id);
    const repeated: boolean = seen.has(id);
    if (repeated || members.size !== set.entries.length)
      report(new EnvironmentFault(at, `Repeated light selection ${set.id}`));
    if (repeated) continue;
    seen.add(id);
    sets.push({
      id,
      image: set.image,
      lights: [...members].flatMap((member: string) => {
        const light = entries.get(member);
        if (!light)
          report(new EnvironmentFault([...at, "entries"], `Missing emitter ${member}`));
        return light ? [light] : [];
      }),
    });
  }
}
