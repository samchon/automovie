import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { couplingCoordinates } from "./couplingCoordinates";

/** Include the coordinates tied to a demand, even across several couplings. */
export function connectedCoordinates(
  rig: IAutoMovieResolvedRig,
  demand: ReadonlySet<number>,
): ReadonlySet<number> {
  if (demand.size === 0 || rig.couplings.length === 0) return demand;
  if (demand.size === rig.coordinates.length) return demand;
  const reached = new Set(demand);
  // A coupling is an undirected dependency. A star has the same connected
  // component with only two edges per additional member, even for sums.
  const neighbors: (number[] | undefined)[] = [];
  for (const coupling of rig.couplings) {
    const members = couplingCoordinates(rig, coupling);
    if (members.length < 2) continue;
    const first = members[0]!;
    neighbors[first] ??= [];
    const others: number[] = neighbors[first];
    for (let i = 1; i < members.length; ++i) {
      const next = members[i]!;
      others.push(next);
      (neighbors[next] ??= []).push(first);
    }
  }
  // Set iteration visits each newly reached coordinate once.
  for (const coordinate of reached)
    for (const next of neighbors[coordinate] ?? []) reached.add(next);
  return reached;
}
