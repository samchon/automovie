import type { IAutoMovieModelProducts } from "@automovie/interface";

import { couplingTerms } from "../articulated-rig/couplingTerms";
import type { IModelContents } from "./IModelContents";

export function modelDrivers(
  record: IModelContents.IDrive,
): IAutoMovieModelProducts["drivenParts"] {
  const edges: Map<string, Set<string>> = new Map();
  for (const joint of record.joints) edges.set(joint.id, new Set());
  for (const joint of record.joints)
    if (joint.parent) edges.get(joint.parent)!.add(joint.id);
  for (const { id, follows } of record.affordances) {
    if (!follows) continue;
    for (const leader of couplingTerms(follows)) {
      edges.get(leader.id)?.add(id);
      if (follows.reversible) edges.get(id)?.add(leader.id);
    }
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
