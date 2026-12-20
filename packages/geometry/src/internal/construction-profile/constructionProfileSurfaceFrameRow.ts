import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

/*
 * Copy actual frame value/first/second operands without manufacturing absent
 * data.
 */
export function constructionProfileSurfaceFrameRow(
  frame: IAutoMovieLoftSectionFrame,
): number[] {
  return [...frame.origin, ...frame.u, ...frame.v];
}
