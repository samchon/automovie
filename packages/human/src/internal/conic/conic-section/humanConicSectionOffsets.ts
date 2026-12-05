import type { IAutoMovieHumanConicSection } from "@automovie/interface";

/** Offsets of every anchor's first field, and the offset of the first shoulder. */
export function humanConicSectionOffsets(
  layout: IAutoMovieHumanConicSection.ILayout,
): IAutoMovieHumanConicSection.IOffsetsResult {
  const at: number[] = [];
  let cursor: number = 0;
  for (const anchor of layout.anchors) {
    at.push(cursor);
    cursor +=
      anchor.kind === "m" || anchor.mid === true
        ? 1
        : anchor.kind === "f"
          ? 3
          : 2;
  }
  return { at, shoulders: cursor };
}
