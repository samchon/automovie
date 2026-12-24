import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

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
  corners: readonly Vector[],
  tolerance: number,
): boolean {
  if (
    bearer.solid?.shape.kind === "terrain" ||
    !borne.site ||
    borne.site.surface.type === "point"
  )
    return true;
  if (borne.site.surface.type === "patch") {
    const own: readonly Vector[] = borne.site.surface.outline.map(({ x, z }) =>
      Rigid.preparePoint(borne.at)({ x, y: 0, z }),
    );
    return corners.every((corner) =>
      own.some((one) => V.distance(one, corner) <= tolerance),
    );
  }
  if (bearer.site?.surface.type !== "patch") return false;
  const border: readonly Vector[] = bearer.site.surface.outline.map(
    ({ x, z }) => ({ x, y: 0, z }),
  );
  return corners.map(Rigid.prepareLocalPoint(bearer.at)).every(({ x, z }) =>
    border.every((last, index) => {
      const first: Vector = border.at(index - 1)!;
      const side: Vector = V.subtract(last, first);
      const away: Vector = V.subtract({ x, y: 0, z }, first);
      const part: number = Math.min(
        1,
        Math.max(0, V.dot(away, side) / V.dot(side, side)),
      );
      return V.length(V.addScaled(away, side, -part)) > tolerance;
    }),
  );
}
