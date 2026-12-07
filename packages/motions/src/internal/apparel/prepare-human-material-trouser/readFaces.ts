import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ORIGIN } from "../../reference-frames/ORIGIN";
import type { IObservedFace } from "./IObservedFace";
import type { ShapeContact } from "./ShapeContact";
import { vertex } from "./vertex";

/**
 * Pose each wall face a solid's box meets, after the swept face broad phase
 * (JoltPhysics 7f019b7, CollideConvexVsTriangles.cpp). A prism thicker by
 * the film's refinement supplies a solid convex support map; a degenerate
 * face keeps its points.
 */
export function readFaces(
  indices: readonly (readonly number[])[],
  met: readonly boolean[],
  positions: readonly number[],
): (IObservedFace | undefined)[] {
  const vector: typeof AutoMovieEngineVector3 = AutoMovieEngineVector3;
  return indices.map((face, index): IObservedFace | undefined => {
    if (!met[index]) return undefined;
    const points: IAutoMovieVector3[] = face.map((i) => vertex(positions, i));
    const [a, b, c] = points;
    const normal: IAutoMovieVector3 = vector.cross(
      vector.subtract(b!, a!),
      vector.subtract(c!, a!),
    );
    if (vector.length(normal) === 0) return { points };
    const depth: IAutoMovieVector3 = vector.scale(
      vector.normalize(normal),
      AutoMovieEngineFilmTolerance.REFINEMENT / 2,
    );
    const centre: IAutoMovieVector3 = vector.mean(points);
    const geometry: ShapeContact = AutoMovieEnginePhysics.prepareShapeContact({
      id: `cloth-face-${index}`,
      material: "cloth",
      kind: "hull",
      transform: ORIGIN,
      points: points.flatMap((point) => {
        const local: IAutoMovieVector3 = vector.subtract(point, centre);
        return [vector.add(local, depth), vector.subtract(local, depth)];
      }),
    });
    const pose: IAutoMovieRigidTransform = {
      position: centre,
      rotation: ORIGIN.rotation,
    };
    return { geometry, pose, bounds: geometry.bounds(pose) };
  });
}
