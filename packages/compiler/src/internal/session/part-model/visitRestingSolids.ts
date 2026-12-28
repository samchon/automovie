import {
  AutoMovieGeometryRigidTransform,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { placedSolids } from "./placedSolids";

/** The fixed obstacles shared by passage and playback. A car can move without moving its rails. */
export function visitRestingSolids(
  { occurrences, ways }: Pick<IAutoMovieGeometryPartSpaceCompiled, "occurrences" | "ways">,
  visit: (path: readonly string[], shapes: readonly IAutoMoviePhysicalShape[]) => void,
): void {
  for (const { activeStatic, path, compiled, worldFrame } of occurrences)
    if (activeStatic) visit(path, placedSolids(compiled, worldFrame));
  if (!ways) return;
  for (const { path, track, sections } of ways) {
    if (!sections.length) continue;
    const place = AutoMovieGeometryRigidTransform.prepareCompose(track.frame);
    for (const { source, shapes } of sections)
      visit([...path, source.id], shapes.map((shape) => ({ ...shape, transform: place(shape.transform) })));
  }
}
