import type { IAutoMovieResolvedFrameDerived, IAutoMovieResolvedStaging } from "@automovie/interface";

import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { rigidFrameLink } from "../way-playing/rigidFrameLink";

/** A moving reference that can lead a root but cannot store its curves in one link. */
export function derivedBearer(
  staging: IAutoMovieResolvedStaging,
  body: number,
  relation: number,
  seconds?: Float64Array,
  at?: number,
): IAutoMovieResolvedFrameDerived | null {
  const [a, b] = staging.statements[relation]!.frames;
  const linkA = a && rigidFrameLink(a, seconds, at);
  const linkB = b && rigidFrameLink(b, seconds, at);
  const other = linkA?.body === body
    ? b
    : linkB?.body === body ? a : undefined;
  return other?.type === "derived" && !bodiesOfFrame(other).includes(body) ? other : null;
}
