import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartFrameFacing,
} from "@automovie/interface";

import type { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";

/** State a translated frame oriented by out and along directions. */
export function declareFacing(
  xyz: AutoMovieArchetypeLocalFrame.Point,
  out: AutoMovieArchetypeLocalFrame.Direction,
  along?: AutoMovieArchetypeLocalFrame.Direction,
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartFrameFacing, string> {
  return { type: "facing", xyz, out, ...(along !== undefined ? { along } : {}) };
}
