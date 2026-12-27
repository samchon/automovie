import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import { sameContent } from "../frame-reading/sameContent";

/** A held frame reads a resolved moment. Different scopes can spell that moment differently. */
export function sameAxes(
  a: IAutoMovieResolvedFrame,
  b: IAutoMovieResolvedFrame,
): boolean {
  if (a.type !== b.type) return false;
  if (
    a.type === "derived" &&
    b.type === "derived" &&
    a.rule.type === "held" &&
    b.rule.type === "held"
  )
    return a.moment === b.moment && sameContent(a.of, b.of);
  return sameContent(a, b);
}
