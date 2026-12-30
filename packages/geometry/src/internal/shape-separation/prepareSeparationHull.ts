import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { weldDistance } from "../mesh-topology/weldDistance";
import { identity } from "../rigid-transforms/transform/identity";
import { cross } from "../vectors/vector3/cross";
import { distance } from "../vectors/vector3/distance";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationDisc } from "./ISeparationDisc";
import { assembleSeparationCore } from "./assembleSeparationCore";
import { prepareSeparationFace } from "./prepareSeparationFace";

/**
 * Prepare the hull of any points: a volume, or the flat face, the line or the one
 * point that they span.
 *
 * @param points One point at least, metres.
 * @param radius Metres by which the hull is grown.
 * @param disc The disc that grows it before the radius.
 * @param transform Placement after classifying the points in their own frame.
 */
export function prepareSeparationHull(
  points: readonly IAutoMovieVector3[],
  radius: number,
  disc: ISeparationDisc | null = null,
  transform?: IAutoMoviePhysicalShape["transform"],
): ISeparationCore {
  const { translation: position, rotation } = identity();
  const near: number = weldDistance(
    points.reduce(
      (most, { x, y, z }) =>
        Math.max(most, Math.abs(x), Math.abs(y), Math.abs(z)),
      0,
    ),
  );
  if (points.length > 3) {
    const { faces, vertices }: IAutoMoviePhysicalHullFaces.IHull = buildPhysicalHullFaces(
      points,
      false,
    );
    if (faces.length > 0)
      return assembleSeparationCore(transform ?? { position, rotation }, vertices,
        faces.map(({ loop }) => loop.map((corner) => vertices.indexOf(corner))), faces.map((
          { normal },
        ) => normal), radius, disc);
  }
  const first: IAutoMovieVector3 = points[0]!;
  const last: IAutoMovieVector3 = furthest((point) => distance(point, first));
  const long: number = distance(first, last);
  if (long <= near)
    return assembleSeparationCore(transform ?? { position, rotation }, [first], [], [], radius, disc);
  const along: IAutoMovieVector3 = scale(subtract(last, first), 1 / long);
  const square = (point: IAutoMovieVector3): IAutoMovieVector3 => cross(
    along,
    subtract(point, first),
  );
  const side: IAutoMovieVector3 = square(
    furthest((point) => length(square(point))),
  );
  const wide: number = length(side);
  if (wide > near)
    return prepareSeparationFace(points, scale(side, 1 / wide), radius, disc, transform);
  const ends: readonly IAutoMovieVector3[] = [
    furthest((point) => -dot(point, along)),
    furthest((point) => dot(point, along)),
  ];
  return assembleSeparationCore(
    transform ?? { position, rotation },
    ends,
    [],
    [],
    radius,
    disc,
  );

  /** The first of the points that have most of something. */
  function furthest(
    read: (point: IAutoMovieVector3) => number,
  ): IAutoMovieVector3 {
    return points.reduce((best, point) =>
      read(point) > read(best) ? point : best,
    );
  }
}
