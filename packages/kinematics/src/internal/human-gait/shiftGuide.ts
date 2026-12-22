import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGaitGuide } from "./IGaitGuide";

/** The same reference path at another place. */
export function shiftGuide(guide: IGaitGuide, by: IAutoMovieVector3): IGaitGuide {
  function shift<T extends { position: IAutoMovieVector3 }>(one: T): T {
    return { ...one, position: V.add(one.position, by) };
  }
  if (guide.type === "eased") return { ...guide, knots: guide.knots.map(shift) };
  if (guide.type !== "steps") return { ...guide, root: shift(guide.root) };
  const { path } = guide;
  return { ...guide, path: { ...path, first: shift(path.first), last: shift(path.last),
    spans: path.spans.map((span) => ({ ...span, from: V.add(span.from, by), to: V.add(span.to, by) })) } };
}
