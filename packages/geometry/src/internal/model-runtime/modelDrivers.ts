import type { IAutoMovieModelProducts } from "@automovie/interface";

import { lawLeaders } from "../articulated-rig/lawLeaders";
import type { IModelContents } from "./IModelContents";

export function modelDrivers(
  record: IModelContents.IDrive,
  targetJoint?: string,
): IAutoMovieModelProducts["drivenParts"] {
  // Check directed coupling dependencies for cycles before adding reversible inverse edges,
  // matching `modelState.ts`'s cycle refusal.
  const directedLeaders: Map<string, Set<string>> = new Map();
  const addDirected = (follower: string, leader: string): void => {
    let set: Set<string> | undefined = directedLeaders.get(follower);
    if (!set) directedLeaders.set(follower, (set = new Set()));
    set.add(leader);
  };
  for (const law of record.laws)
    for (const leader of lawLeaders(law)) addDirected(law.id, leader);
  for (const coupling of record.poseCouplings ?? [])
    addDirected(coupling.id, coupling.leader);
  const done: Set<string> = new Set();
  const active: Set<string> = new Set();
  const stack: string[] = [];
  const visitDirected = (id: string): void => {
    if (done.has(id)) return;
    if (active.has(id))
      throw new RangeError(
        `Cyclic transmission through ${stack.slice(stack.indexOf(id)).join(", ")}`,
      );
    active.add(id);
    stack.push(id);
    for (const leader of directedLeaders.get(id) ?? []) visitDirected(leader);
    stack.pop();
    active.delete(id);
    done.add(id);
  };
  for (const follower of directedLeaders.keys()) visitDirected(follower);

  const edges: Map<string, Set<string>> = new Map();
  const addEdge = (from: string, to: string): void => {
    let next: Set<string> | undefined = edges.get(from);
    if (!next) edges.set(from, (next = new Set()));
    next.add(to);
  };
  for (const joint of record.joints)
    if (joint.parent) addEdge(joint.parent, joint.id);
  for (const law of record.laws)
    for (const leader of lawLeaders(law)) {
      addEdge(leader, law.id);
      if (law.reversible) addEdge(law.id, leader);
    }
  for (const coupling of record.poseCouplings ?? [])
    addEdge(coupling.leader, coupling.id);

  if (targetJoint !== undefined) {
    if (!record.joints.some((joint) => joint.id === targetJoint)) return {};
    const ids: Set<string> = new Set([targetJoint]);
    for (const id of ids)
      for (const child of edges.get(id) ?? []) ids.add(child);
    const driven: string[] = [];
    for (let i: number = 0; i < record.partIds.length; ++i) {
      const part: string = record.partIds[i]!;
      const owner: string | undefined = record.links[part];
      if (owner !== undefined && ids.has(owner)) driven.push(part);
    }
    return { [targetJoint]: driven };
  }

  const partsByLink: Map<string, { readonly part: string; readonly index: number }[]> = new Map();
  for (let i: number = 0; i < record.partIds.length; ++i) {
    const part: string = record.partIds[i]!;
    const owner: string | undefined = record.links[part];
    if (owner === undefined) continue;
    let bucket = partsByLink.get(owner);
    if (!bucket) partsByLink.set(owner, (bucket = []));
    bucket.push({ part, index: i });
  }

  return Object.fromEntries(
    record.joints.map((joint) => {
      const ids: Set<string> = new Set([joint.id]);
      for (const id of ids)
        for (const child of edges.get(id) ?? []) ids.add(child);
      if (ids.size === 1) {
        const own = partsByLink.get(joint.id);
        return [joint.id, own ? own.map(({ part }) => part) : []];
      }
      const driven: { readonly part: string; readonly index: number }[] = [];
      for (const id of ids) {
        const bucket = partsByLink.get(id);
        if (bucket) driven.push(...bucket);
      }
      driven.sort((a, b) => a.index - b.index);
      return [joint.id, driven.map(({ part }) => part)];
    }),
  );
}
