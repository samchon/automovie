import type {
  IAutoMovieModelRelation,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { weldDistance } from "../mesh-topology/weldDistance";
import { axis } from "../rigid-transforms/transform/axis";
import { identity } from "../rigid-transforms/transform/identity";
import { prepareSeparationFace } from "../shape-separation/prepareSeparationFace";
import { distance } from "../vectors/vector3/distance";
import { dot } from "../vectors/vector3/dot";
import { scale } from "../vectors/vector3/scale";
import type { IRelationBody } from "./IRelationBody";
import type { IRelationThing } from "./IRelationThing";

/** Cosine of the angle from the way out at which a face is a side of the part. */
const SIDE: number = Math.SQRT1_2;

/**
 * Take the end of a part that lies farthest along one of the part's own axes.
 *
 * It is the face through the farthest point that looks most nearly that way, so a
 * slanted cut counts whole. Where several do so equally, as round the pole of a
 * dome, or only sides meet there, as at a sharp tip, it is the farthest points
 * alone.
 */
export function relationEnd(
  thing: IRelationThing,
  end: IAutoMovieModelRelation.IEnd["end"],
): IRelationThing {
  const { bodies } = thing;
  const { carrier } = bodies[0]!;
  if (
    carrier.type !== "part" ||
    bodies.some((body) => body.carrier.rest !== carrier.rest)
  )
    throw new RangeError(`${thing.name} is several parts, so it has no one end`);
  const name: "x" | "y" | "z" = end.startsWith("x")
    ? "x"
    : end.startsWith("y")
      ? "y"
      : "z";
  const toward: IAutoMovieVector3 = scale(
    axis(carrier.rest.transform ?? identity(), name),
    end.endsWith("max") ? 1 : -1,
  );
  let far: number = -Infinity;
  let reach: number = 0;
  for (const { points, radius } of bodies) for (const point of points) {
    far = Math.max(far, dot(toward, point) + radius);
    reach =
      Math.max(reach, Math.abs(point.x) + radius, Math.abs(point.y) + radius, Math.abs(point.z) + radius);
  }
  const near: number = weldDistance(reach);
  const faces: readonly IAutoMoviePhysicalHullFaces.IFace[] = bodies.some((
    { radius },
  ) => radius) ? []
    : buildPhysicalHullFaces(bodies.flatMap(({ points }) => points), false).faces.filter((
      { normal, loop },
    ) =>
      dot(normal, toward) > SIDE && loop.some((point) => dot(toward, point) >= far - near));
  const facing: number = Math.max(
    ...faces.map(({ normal }) => dot(normal, toward)),
  );
  // Rounding of its corners turns a face by twice their distance over its width.
  const best: readonly IAutoMoviePhysicalHullFaces.IFace[] = faces.filter(
    ({ normal, loop }) =>
      (facing - dot(normal, toward)) * Math.max(...loop.map((point) => distance(point, loop[0]!))) <= 2 * near,
  );
  const { normal, offset }: Pick<IAutoMoviePhysicalHullFaces.IFace, "normal" | "offset"> =
    best.length === 1 ? best[0]! : { normal: toward, offset: far };
  return {
    name: `the ${end} end of ${thing.name}`,
    bodies: bodies.flatMap((body): IRelationBody[] => {
      const { radius } = body;
      const points: readonly IAutoMovieVector3[] = body.points.filter(
        (point) => dot(normal, point) + radius >= offset - near,
      );
      return points.length
        ? [
            {
              ...body,
              points,
              core: () => prepareSeparationFace(points, normal, radius),
            },
          ]
        : [];
    }),
  };
}
