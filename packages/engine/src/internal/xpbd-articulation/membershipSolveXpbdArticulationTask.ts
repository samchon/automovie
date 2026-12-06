import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

export function membershipSolveXpbdArticulationTask(
  tree: AutoMovieEngineXpbdArticulation.ITree,
  bodies: readonly AutoMovieEngineXpbdBody[],
): boolean[] {
  const states: boolean[] = [];
  for (const body of bodies) {
    const state: number | undefined = tree.places[body.handle];
    if (state !== undefined && tree.states[state]!.body === body)
      states[state] = true;
  }
  return states;
}
