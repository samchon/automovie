import type { IAutoMovieSubjectMemberSummary } from "@automovie/interface";

import { AutoMovieCoreSubjectMemberSampleLimit } from "../../constants/AutoMovieCoreSubjectMemberSampleLimit";
import { compareCodeUnits } from "../text-order/compareCodeUnits";

export function memberSummary(
  ids: readonly string[],
  offset: number,
): IAutoMovieSubjectMemberSummary {
  const sorted: string[] = [...ids].sort(compareCodeUnits);
  const start: number = Math.min(offset, sorted.length);
  const items: string[] = sorted.slice(
    start,
    start + AutoMovieCoreSubjectMemberSampleLimit,
  );
  return {
    total: sorted.length,
    offset: start,
    items,
    omitted: sorted.length - items.length,
  };
}
