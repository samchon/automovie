import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";
import { declareStandingMirror } from "./declareStandingMirror";
import { declareWallMirror } from "./declareWallMirror";
import { drawStandingMirror } from "./drawStandingMirror";
import { drawWallMirror } from "./drawWallMirror";

/** Hand a mirror on to the builder of its kind. */
export function createMirrorArchetype(
  params: AutoMovieArchetypeMirror.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMirror.Affordance,
  AutoMovieArchetypeMirror.Dimension
> {
  switch (params.kind) {
    case "wall":
      return declareWallMirror(drawWallMirror(params, seed), params);
    case "cheval":
      return declareStandingMirror(drawStandingMirror(params, seed), params);
  }
}
