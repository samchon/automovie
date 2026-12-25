import type {
  IAutoMovieResolvedMoment,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { nameStatement } from "../motion-measuring/nameStatement";

/** A moment as text: the id of its instant, or the edge of its statement. One that nothing gives is told as such. */
export function nameMoment(
  { moments }: IAutoMovieResolvedStaging,
  moment: number,
): string {
  if (moment < 0) return "a moment that nothing gives";
  const { side, statement }: IAutoMovieResolvedMoment = moments[moment]!;
  if (statement === null) return `${side} of the staging`;
  return side === "at"
    ? nameStatement(statement)
    : `${side} of ${nameStatement(statement)}`;
}
