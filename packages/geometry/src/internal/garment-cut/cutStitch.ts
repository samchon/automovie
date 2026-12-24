import type { IAutoMovieGarmentSeam } from "@automovie/interface";

import type { ICutRun } from "./ICutRun";
import type { ICutSide } from "./ICutSide";
import type { ICutStitch } from "./ICutStitch";
import { cutPairs } from "./cutPairs";
import { cutSide } from "./cutSide";

/** Match the two sides of a seam, which run in opposite directions. */
export function cutStitch(
  seam: IAutoMovieGarmentSeam,
  runs: ReadonlyMap<string, Map<string, ICutRun>>,
): ICutStitch {
  const a: ICutSide = cutSide(seam.a, runs);
  const b: ICutSide = cutSide(seam.b, runs);
  if (
    seam.ease !== "spread" &&
    Math.abs(a.length - b.length - (seam.ease ?? 0)) > a.spans[0]!.run.near
  )
    throw new RangeError(`Ease mismatch on seam ${seam.id}`);
  if (
    (seam.a[0]!.to -
    seam.a[0]!.from) * (seam.b[0]!.to -
    seam.b[0]!.from) >=
    0
  )
    throw new RangeError(`Seam ${seam.id} must join oppositely directed runs`);
  return cutPairs(seam.id, a, b, seam.mark ?? false);
}
