import type { IAutoMovieCompiledModel, IAutoMovieVector3 } from "@automovie/interface";

import type { LineSection } from "./lineMesh";

/** What a line looks like across, with the direction of its width in the pose. */
export function lineSection(
  { radius, section }: IAutoMovieCompiledModel.ILine, across: IAutoMovieVector3 | null,
): LineSection {
  return section ? { width: section.width, thickness: section.thickness, across: across! } : radius!;
}
