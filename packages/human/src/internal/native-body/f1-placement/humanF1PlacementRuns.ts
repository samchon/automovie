import { HUMAN_F1_PLACING_TABLE } from "../f1/HUMAN_F1_PLACING_TABLE";
import { resolveHumanPlacementRuns } from "../placement/resolveHumanPlacementRuns";

/** The owning segment for each straight run of a family's path in F1's placing table. */
export function humanF1PlacementRuns(family: string): string[] {
  return resolveHumanPlacementRuns(HUMAN_F1_PLACING_TABLE, family);
}
