import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";
import { preparePhysicalShapeBounds } from "../physical-bounds/preparePhysicalShapeBounds";
import { inverse } from "../rigid-transforms/rigidTransform/inverse";

/** Keep the space solids that can meet the passage in XY, in declaration order. */
export function prepareOpeningBlockers(
  solids: readonly IAutoMoviePhysicalShape[],
): (
  opening: Pick<IAutoMovieGeometryPartSpaceCompiled.IOpening, "worldFrame" | "basePassage">,
) => readonly IAutoMoviePhysicalShape[] {
  const entries = solids.map((solid) => ({
    solid,
    bounds: preparePhysicalShapeBounds(solid),
    // The circumscribed 24-gon extends by less than 1% of the radius.
    pad: solid.kind === "sphere" || solid.kind === "capsule" ? solid.radius * 0.01 : 0,
  }));
  return ({ worldFrame, basePassage }) => {
    if (!entries.length || !basePassage.length) return [];
    const toWall = inverse({ position: worldFrame.translation, rotation: worldFrame.rotation });
    let left: number = Infinity;
    let right: number = -Infinity;
    let bottom: number = Infinity;
    let top: number = -Infinity;
    for (const [x, y] of basePassage) {
      left = Math.min(left, x);
      right = Math.max(right, x);
      bottom = Math.min(bottom, y);
      top = Math.max(top, y);
    }
    const found: IAutoMoviePhysicalShape[] = [];
    for (const { solid, bounds, pad } of entries) {
      const { min, max } = bounds(toWall);
      if (min.x - pad < right && max.x + pad > left && min.y - pad < top && max.y + pad > bottom)
        found.push(solid);
    }
    return found;
  };
}
