import type { IAutoMovieHumanConicLoft, IAutoMovieHumanConicSection } from "@automovie/interface";
import { humanConicSectionOffsets } from "../../conic/conic-section/humanConicSectionOffsets";

/**
 * A child's size where it leaves its parent: the mean reach of its first
 * section's four extremes, mm.
 */
export function humanRootMergeSize(family: IAutoMovieHumanConicLoft.IFamily): number {
  const at: number[] = humanConicSectionOffsets(family.layout).at;
  const reaches: number[] = family.layout.anchors.flatMap(
    (anchor: IAutoMovieHumanConicSection.IAnchor, k: number): number[] =>
      anchor.kind === "u"
        ? [Math.abs(family.values[at[k]!]![1]!)]
        : anchor.kind === "v"
          ? [Math.abs(family.values[at[k]! + 1]![1]!)]
          : [],
  );
  return (
    reaches.reduce((sum: number, r: number): number => sum + r, 0) /
    reaches.length
  );
}
