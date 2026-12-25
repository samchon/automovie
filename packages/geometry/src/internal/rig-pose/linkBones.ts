import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { inverse, multiply } from "../rotation/quaternion";
import type { INumberedRig } from "./INumberedRig";
import { linkPlace } from "./linkPlace";
import { linkTurn } from "./linkTurn";

/**
 * List the placed links by name, each with the one that it hangs on, as skins read them.
 *
 * @param frames What `placeLinks` wrote.
 */
export function linkBones(
  { links }: Pick<INumberedRig, "links">,
  frames: ArrayLike<number>,
): readonly IAutoMovieResolvedBone[] {
  return links.map(({ id, parent }, link): IAutoMovieResolvedBone => {
    const worldRotation = linkTurn(frames, link);
    return {
      bone: id,
      parent: parent < 0 ? null : links[parent]!.id,
      localRotation: parent < 0
        ? worldRotation
        : multiply(inverse(linkTurn(frames, parent)), worldRotation),
      worldPosition: linkPlace(frames, link),
      worldRotation,
    };
  });
}
