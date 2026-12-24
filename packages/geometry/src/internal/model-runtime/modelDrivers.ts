import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IModelContent } from "./IModelContent";

export function modelDrivers(record: IModelContent): IAutoMovieModelProducts["drivenParts"] {
  const edges: Map<string, Set<string>> = new Map();
  for (const joint of record.joints) edges.set(joint.id, new Set());
  for (const joint of record.joints) if (joint.parent) edges.get(joint.parent)!.add(joint.id);
  for (const { id, follows } of record.model.affordances) {
    if (!follows) continue;
    edges.get(follows.id)?.add(id);
    if (follows.reversible) edges.get(id)?.add(follows.id);
  }
  return Object.fromEntries(record.joints.map((joint) => {
    const ids: Set<string> = new Set([joint.id]);
    for (const id of ids) for (const child of edges.get(id) ?? []) ids.add(child);
    return [joint.id, record.model.parts.filter((part) => ids.has(record.links[part.id]!)).map((part) => part.id)];
  }));
}
