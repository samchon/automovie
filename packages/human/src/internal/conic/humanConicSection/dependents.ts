import type { IAutoMovieHumanConicSection } from "@automovie/interface";

export function dependents(
  layout: IAutoMovieHumanConicSection.ILayout,
): number[] {
  return layout.anchors
    .map((_: IAutoMovieHumanConicSection.IAnchor, k: number): number => k)
    .filter(
      (k: number): boolean =>
        layout.anchors[k]!.kind === "m" || layout.anchors[k]!.kind === "i",
    )
    .sort(
      (a: number, b: number): number =>
        (layout.anchors[a]!.level ?? 1) - (layout.anchors[b]!.level ?? 1),
    );
}
