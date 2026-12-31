import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieClipMap,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import { clipChainRatio } from "./clipChainRatio";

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
  if (!chains.length && pairs.length < 2) return 1;
  const rigLinks: Map<string, number> = new Map();
  for (let i: number = 0; i < rig.links.length; ++i)
    rigLinks.set(rig.links[i]!.id, i);
  const clipLinks: Map<string, number> = new Map();
  for (let i: number = 0; i < links.length; ++i)
    clipLinks.set(links[i]!.id, i);
  const both = [...pairs, ...chains.flatMap(({ from, to }) => [{ from: from[0], to: to[0] }, { from: from[1], to: to[1] }])].map(
    ({ from, to }) => ({
      source: vectorAt(compared.places, 3 * (clipLinks.get(from) ?? -1)),
      target: vectorAt(rested, 7 * (rigLinks.get(to) ?? -1)),
    }),
  );
  let farthest: number = 0;
  let ratio: number = 1;
  for (let i: number = 0; i < both.length; ++i) {
    const one = both[i]!;
    for (let j: number = i + 1; j < both.length; ++j) {
      const other = both[j]!;
      const target: number = AutoMovieGeometryVector3.distance(one.target, other.target);
      if (target <= farthest) continue;
      const source: number = AutoMovieGeometryVector3.distance(one.source, other.source);
      if (source === 0) continue;
      const scale = clipChainRatio(target, source);
      if (typeof scale === "string") continue;
      farthest = target;
      ratio = scale;
    }
  }
  return ratio;
}
