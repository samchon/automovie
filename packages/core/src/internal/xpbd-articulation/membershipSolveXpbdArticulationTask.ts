import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

export function membershipSolveXpbdArticulationTask(
  tree: AutoMovieCoreXpbdArticulation.ITree,
  bodies: readonly AutoMovieCoreXpbdBody[],
): boolean[] {
  const states: boolean[] = [];
  for (const body of bodies) {
    const state: number | undefined = tree.places[body.handle];
    if (state !== undefined && tree.states[state]!.body === body)
      states[state] = true;
  }
  return states;
}
