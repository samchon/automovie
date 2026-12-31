import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISitePlace } from "./ISitePlace";

/**
 * Whether the whole surface of the borne side lies on the bearing one, so that the area of the
 * contact goes with it while it slides.
 *
 * It does not where a border of the bearing side cuts it.
 *
 * @param corners Those of the area, metres in the world.
 */
export function liesWhole(
  bearer: ISitePlace,
  borne: ISitePlace,
  corners: readonly IAutoMovieVector3[],
  tolerance: number,
): boolean {
  if (
    bearer.solid?.shape.kind === "terrain" ||
    !borne.site ||
    borne.site.surface.type === "point"
  )
    return true;
  if (borne.site.surface.type === "patch") {
    const place = AutoMovieGeometryRigidTransform.preparePoint(borne.at);
    return borne.site.surface.outline.every(({ x, z }) => {
      const one = place({ x, y: 0, z });
      return corners.some((corner) => AutoMovieGeometryVector3.distance(one, corner) <= tolerance);
    });
  }
  if (bearer.site?.surface.type !== "patch") return false;
  const border: readonly IAutoMovieVector3[] = bearer.site.surface.outline.map(
    ({ x, z }) => ({ x, y: 0, z }),
  );
  return corners.map(AutoMovieGeometryRigidTransform.prepareLocalPoint(bearer.at)).every(({ x, z }) =>
    border.every((last, index) => {
      const first: IAutoMovieVector3 = border.at(index - 1)!;
      const side: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(last, first);
      const away: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract({ x, y: 0, z }, first);
      const part: number = Math.min(
        1,
        Math.max(0, AutoMovieGeometryVector3.dot(away, side) / AutoMovieGeometryVector3.dot(side, side)),
      );
      return AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.addScaled(away, side, -part)) > tolerance;
    }),
  );
}
