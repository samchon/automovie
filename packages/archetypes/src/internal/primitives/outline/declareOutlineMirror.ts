import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlineMirror,
} from "@automovie/interface";

import type { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";

/** The closing entry that mirrors the stated outline half across a line. */
export function declareOutlineMirror(input: AutoMovieArchetypeOutline.IMirror): AutoMovieArchetypeOutline.Ring {
  const point: IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlineMirror, string> =
    input.at === undefined
      ? { across: input.across }
      : { across: input.across, at: input.at };
  return [point];
}
