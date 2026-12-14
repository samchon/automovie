import { IAutoMovieScriptNode } from "@automovie/interface";

/**
 * Which parent kinds each node kind may refine. The refinement tree is
 * deliberately permissive where the design is silent (a tiny film may go
 * straight `intent → beat`), but never inverted: an act cannot hang under a
 * scene, a beat is always a leaf. `intent` is absent here because it is the
 * root and may have no parent at all.
 */
export const ALLOWED_PARENTS: Record<
  Exclude<IAutoMovieScriptNode["kind"], "intent">,
  ReadonlyArray<IAutoMovieScriptNode["kind"]>
> = {
  act: ["intent", "group"],
  scene: ["intent", "act", "group"],
  group: ["intent", "act", "scene"],
  beat: ["intent", "act", "scene", "group"],
};
