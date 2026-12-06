import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeMachine } from "../../architecture/AutoMovieArchetypeMachine";
import { MACHINE_PRODUCERS } from "./MACHINE_PRODUCERS";

/** Read a saved machine recipe and call the corresponding fixed producer. */
export function createMachineArchetype(
  params: AutoMovieArchetypeMachine.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeMachine.Affordance,
  AutoMovieArchetypeMachine.Dimension
> {
  const kind: AutoMovieArchetypeMachine.Kind = params.kind;

  // Saved recipes may state any model. The canonical draw checks it against this kind's table.
  return MACHINE_PRODUCERS[kind](params, seed);
}
