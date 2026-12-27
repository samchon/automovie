import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieClipMap,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import { clipChainRatio } from "./clipChainRatio";
import { findClipLink } from "./findClipLink";

/**
 * The size of a rig over that of the recorded body where no touch tells it.
 *
 * Of all links that the map brings together the two count that lie farthest apart on the
 * rig in the compared pose, because an error of a joint weighs least there.
 *
 * @param rested The links of the rig in the compared pose.
 * @returns 1 where no such pair gives a representable positive scale.
 */
export function compareClipSizes(
  { pairs, chains }: IAutoMovieClipMap,
  rig: IAutoMovieResolvedRig,
  links: readonly IClipLink[],
  compared: Pick<IClipFrame, "places">,
  rested: Float64Array,
): number {
  const both = [...pairs, ...chains.flatMap(({ from, to }) => [{ from: from[0], to: to[0] }, { from: from[1], to: to[1] }])].map(
    ({ from, to }) => ({
      source: vectorAt(compared.places, 3 * findClipLink(links, from)),
      target: vectorAt(
        rested,
        7 * rig.links.findIndex(({ id }) => id === to),
      ),
    }),
  );
  let farthest: number = 0;
  let ratio: number = 1;
  for (const [index, one] of both.entries())
    for (const other of both.slice(index + 1)) {
      const [source, target] = [
        V.distance(one.source, other.source),
        V.distance(one.target, other.target),
      ];
      if (source === 0 || target <= farthest) continue;
      const scale = clipChainRatio(target, source);
      if (typeof scale === "string") continue;
      farthest = target;
      ratio = scale;
    }
  return ratio;
}
