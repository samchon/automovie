import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartFrameTurns,
} from "@automovie/interface";

import type { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";

/** State a translated frame with ordered intrinsic turns. */
export function declareTurns(
  xyz: AutoMovieArchetypeLocalFrame.Point,
  turns: readonly AutoMovieArchetypeLocalFrame.Turn[],
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartFrameTurns, string> {
  return { type: "turns", xyz, turns };
}
