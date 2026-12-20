import { AutoMovieGeometryPolarSector } from "@automovie/geometry";
import type {
  IAutoMovieArcLengthJet,
  IAutoMoviePolarSector,
} from "@automovie/interface";

import { humanSeamPublish } from "../../seam/seam/humanSeamPublish";

/**
 * A guide's published jet.
 *
 * @param scale A factor on the guide's radius and its derivatives.
 * @returns The arclength jet.
 */
export function humanGuidePublish(
  guide: IAutoMoviePolarSector.IGuide,
  scale: number = 1,
): IAutoMovieArcLengthJet {
  const [p, d1, d2] = AutoMovieGeometryPolarSector.point(
    [scale * guide.value, scale * guide.slope, scale * guide.curvature],
    guide.angle,
  );
  return humanSeamPublish(p, d1, d2);
}
