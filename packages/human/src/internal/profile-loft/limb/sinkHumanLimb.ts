import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanLimbTube } from "./IHumanLimbTube";

/** How deep the end of a tube lies under the common skin, in millimetres. */
export function sinkHumanLimb(
  { reach: { from, to, root, tip, depth, sides }, girdle, tipGirdle }: Pick<IHumanLimbTube, "reach" | "girdle" | "tipGirdle">,
  place: number, direction: number,
): number {
  const before: number = place < root ? (root - place) / (root - from) : 0;
  const after: number = tip === undefined ? 0 : Math.max(0, (place - tip) / (to - tip));
  const cosDir: number = sides ? AutoMovieGeometryMath.cos(direction * Math.PI / 180) : 1;
  const share: number = sides ? cosDir * cosDir : 1;
  return depth * (girdle * share * before * before + (tipGirdle ?? girdle) * after * after);
}
