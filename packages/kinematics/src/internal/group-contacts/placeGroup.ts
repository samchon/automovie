import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieCompilerFinding, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IGroupMember } from "./IGroupMember";
import type { IGroupSite } from "./IGroupSite";
import type { IGroupTouch } from "./IGroupTouch";
import { groupFinding } from "./groupFinding";
import { groupGapLimit } from "./groupGapLimit";
import { readGroupSite } from "./readGroupSite";

export function placeGroup(
  group: number,
  members: ReadonlyMap<number, IGroupMember>,
  touches: readonly IGroupTouch[],
  anchor: IGroupMember,
): IAutoMovieCompilerFinding | null {
  // Each edge fixes a horizontal translation difference. Propagate from
  // the fixed input, then check every redundant equation on the placed sites.
  // hpp-constraints 04a7055d src/explicit-constraint-set.cc:175-195 and
  // tests/explicit-constraint-set.cc:258-286 cover dependency order.
  const edges: Map<number, [number, Vector][]> = new Map();
  for (const index of members.keys()) edges.set(index, []);
  function entered(site: IGroupSite): Vector {
    return readGroupSite(site, members.get(site.index)!.entry.subject).point;
  }
  const deltas: Vector[] = [];
  for (const { a, b } of touches) {
    const delta: Vector = V.subtract(entered(a), entered(b));
    deltas.push(delta);
    edges.get(a.index)!.push([b.index, delta]);
    edges.get(b.index)!.push([a.index, V.scale(delta, -1)]);
  }
  const reached: Set<number> = new Set([anchor.index]);
  for (const index of reached) {
    const from: Vector = members.get(index)!.offset;
    for (const [target, delta] of edges.get(index)!) {
      if (reached.has(target)) continue;
      members.get(target)!.offset = { x: from.x + delta.x, y: 0, z: from.z + delta.z };
      reached.add(target);
    }
  }
  for (const member of members.values())
    if (!reached.has(member.index)) return groupFinding(group, "reference", member.id,
      "a contact path to the anchor", "The starting placement is disconnected from the anchor.");
  for (const [i, { a, b, contact }] of touches.entries()) {
    const gap: number = V.distance(V.add(members.get(a.index)!.offset, deltas[i]!), members.get(b.index)!.offset);
    if (!(gap <= groupGapLimit)) return groupFinding(group, "contact", gap,
      "compatible entered sites at the same height",
      "Horizontal placement cannot close the entered contact cycle or height gap.", ["contacts", contact]);
  }
  return null;
}
