import type { AutoMovieQuadrupedLink } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

/**
 * The entity link that carries a skeleton bone: the bone itself when the
 * closed quadruped link vocabulary names it, else the link it rides rigidly
 * on: the tail for the caudal bars beyond the first, the head for the jaw,
 * the lip and the ears.
 */
export function linkQuadrupedEntityBone(
  bone: AutoMovieArchetypeQuadrupedBody.Bone,
): AutoMovieQuadrupedLink {
  if (bone === "tailMiddle" || bone === "tailTip") return "tail";
  if (bone === "jaw" || bone === "lip" || bone === "leftEar" || bone === "rightEar")
    return "head";
  return bone;
}
