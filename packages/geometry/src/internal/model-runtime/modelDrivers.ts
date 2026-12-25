import type { IAutoMovieModelProducts } from "@automovie/interface";

import { lawLeaders } from "../articulated-rig/lawLeaders";
import type { IModelContents } from "./IModelContents";

export function modelDrivers(
  record: IModelContents.IDrive,
): IAutoMovieModelProducts["drivenParts"] {
  const edges: Map<string, Set<string>> = new Map();
  for (const joint of record.joints) edges.set(joint.id, new Set());
  for (const joint of record.joints)
    if (joint.parent) edges.get(joint.parent)!.add(joint.id);
  for (const law of record.laws)
    for (const leader of lawLeaders(law)) {
      edges.get(leader)?.add(law.id);
      if (law.reversible) edges.get(law.id)?.add(leader);
    }
  return Object.fromEntries(
    record.joints.map((joint) => {
      const ids: Set<string> = new Set([joint.id]);
      for (const id of ids)
        for (const child of edges.get(id) ?? []) ids.add(child);
      return [
        joint.id,
        record.partIds.filter((part) => ids.has(record.links[part]!)),
      ];
    }),
  );
}
