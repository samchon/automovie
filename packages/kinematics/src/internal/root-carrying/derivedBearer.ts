import type { IAutoMovieResolvedFrameDerived, IAutoMovieResolvedStaging } from "@automovie/interface";

import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";

/** A moving reference that can lead a root but cannot store its curves in one link. */
export function derivedBearer(
  staging: IAutoMovieResolvedStaging,
  body: number,
  relation: number,
): IAutoMovieResolvedFrameDerived | null {
  const [a, b] = staging.statements[relation]!.frames;
  const other = a?.type === "fixed" && a.body === body
    ? b
    : b?.type === "fixed" && b.body === body ? a : undefined;
  return other?.type === "derived" && !bodiesOfFrame(other).includes(body) ? other : null;
}
