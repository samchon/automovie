import {
  AutoMovieEnginePhysicalHullFaces,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A set of framed colliders grown by a clearance; the set itself for no clearance.
 */
function grownSet<T extends IAutoMovieMotionHumanColliders.IFramed>(
  set: readonly T[],
  by: number,
): readonly T[] {
  if (!(by > 0) || set.length === 0) return set;
  return set.map(
    (framed: T): T => ({
      ...framed,
      shapes: framed.shapes.map(
        (shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape =>
          grown(shape, by),
      ),
    }),
  );
}

export { grownSet as prepareClearedHumanLimbGoals };

/**
 * A shape grown by a distance, containing its Minkowski sum with a ball of that
 * radius.
 */
function grown(
  shape: IAutoMoviePhysicalShape,
  by: number,
): IAutoMoviePhysicalShape {
  switch (shape.kind) {
    case "sphere":
    case "capsule":
      return { ...shape, radius: shape.radius + by };
    case "box":
      return {
        ...shape,
        halfExtents: {
          x: shape.halfExtents.x + by,
          y: shape.halfExtents.y + by,
          z: shape.halfExtents.z + by,
        },
      };
    case "hull": {
      // A convex body holding a ball of radius rho about a centre, scaled
      // about that centre by 1 + by / rho, contains its sum with a ball of
      // radius by. Rho is the least distance from the centre to a face plane.
      const faces: IAutoMoviePhysicalHullFaces.IHull =
        AutoMovieEnginePhysics.physicalShapeHull(shape);
      const rho: number = Math.min(
        ...faces.faces.map(
          (face: IAutoMoviePhysicalHullFaces.IFace): number =>
            face.offset - AutoMovieEngineVector3.dot(face.normal, faces.centre),
        ),
      );
      // A hull with no volume (no faces, or its centre on a face) has no
      // inner ball to scale by; its bounding sphere about its centre, grown,
      // stands in.
      if (!(rho > 1e-9))
        return {
          id: shape.id,
          material: shape.material,
          transform: {
            position: AutoMovieEngineVector3.add(
              shape.transform.position,
              AutoMovieEngineQuaternion.rotateVector(
                shape.transform.rotation,
                faces.centre,
              ),
            ),
            rotation: shape.transform.rotation,
          },
          kind: "sphere",
          radius: faces.radius + by,
        };
      const scale: number = 1 + by / rho;
      const { hull: _faces, ...rest } = shape;
      const points: IAutoMovieVector3[] = shape.points.map(
        (p: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            faces.centre,
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.subtract(p, faces.centre),
              scale,
            ),
          ),
      );
      return {
        ...rest,
        points,
        // Every posed query of this grown shape can share its local geometry.
        hull: AutoMovieEnginePhysicalHullFaces.build(points),
      };
    }
  }
}
