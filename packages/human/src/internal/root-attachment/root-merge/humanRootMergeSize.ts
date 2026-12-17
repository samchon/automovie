import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

import { AutoMovieHumanConicSection } from "../../../generation/body/surface/AutoMovieHumanConicSection";

/** Average the four extreme reaches at the child's first visible section. */
export function humanRootMergeSize(
  family: IAutoMovieHumanConicLoft.IFamily,
): number {
  const at: number[] = AutoMovieHumanConicSection.offsets(family.layout).at;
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
