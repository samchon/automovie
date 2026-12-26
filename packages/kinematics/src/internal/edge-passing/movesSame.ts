import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IEdgeLift } from "./IEdgeLift";

/** Whether two lifts raise the same link, so that one pose answers both. */
export function movesSame(
  staging: IAutoMovieResolvedStaging,
  one: Pick<IEdgeLift, "statement" | "moving">,
  other: Pick<IEdgeLift, "statement" | "moving">,
): boolean {
  const [a, b]: readonly IAutoMovieResolvedFrame[] = [one, other].map(
    ({ statement, moving }) => staging.statements[statement]!.frames[moving]!,
  );
  return a?.type === "fixed" &&
    b?.type === "fixed" &&
    a.body === b.body &&
    a.link === b.link;
}
