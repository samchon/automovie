import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigSolidCylinder,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPhysicalShapeRaySpan } from "../physical-shape/ray/IPhysicalShapeRaySpan";
import { preparePhysicalShapeSpan } from "../physical-shape/ray/preparePhysicalShapeSpan";
import { inverse } from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import type { ISurfaceCrossing } from "./ISurfaceCrossing";
import type { ISurfaceLineBody } from "./ISurfaceLineBody";

/** Prepare a convex solid, which a line enters once and leaves once. */
export function prepareConvexLine(
  solid: IAutoMoviePhysicalShape | IAutoMovieRigSolidCylinder,
): ISurfaceLineBody {
  const { position, rotation } = solid.transform;
  const back: IAutoMovieQuaternion = inverse(rotation);
  const span: ReturnType<typeof preparePhysicalShapeSpan> = preparePhysicalShapeSpan(
    solid,
  );
  return {
    crossings: (from, along, start) => {
      const own: IAutoMovieVector3 = rotateVector(back, subtract(from, position));
      const way: IAutoMovieVector3 = rotateVector(back, along);
      const enters: IPhysicalShapeRaySpan | undefined = span(own, way);
      // Seen from the other end the line enters where it leaves.
      const leaves: IPhysicalShapeRaySpan | undefined = span(own, scale(way, -1));
      const found: ISurfaceCrossing[] = [];
      if (enters !== undefined)
        found.push({ distance: enters.enter, normal: rotateVector(rotation, enters.normal) });
      if (leaves !== undefined)
        found.push({ distance: -leaves.enter, normal: rotateVector(rotation, leaves.normal) });
      return found.filter(({ distance }) => distance >= start);
    },
    first: (from, along) => {
      const own: IAutoMovieVector3 = rotateVector(back, subtract(from, position));
      const way: IAutoMovieVector3 = rotateVector(back, along);
      const enters: IPhysicalShapeRaySpan | undefined = span(own, way);
      if (enters !== undefined && enters.enter >= 0)
        return { distance: enters.enter, normal: rotateVector(rotation, enters.normal) };
      const leaves: IPhysicalShapeRaySpan | undefined = span(own, scale(way, -1));
      return leaves !== undefined && leaves.enter <= 0
        ? { distance: -leaves.enter, normal: rotateVector(rotation, leaves.normal) }
        : null;
    },
    bend: (point, normal) => {
      const [round, along]: readonly [number, number] = bends(rotateVector(back, subtract(point, position)), rotateVector(back, normal));
      const bend: Float64Array = new Float64Array(9);
      for (
        const [column, axis] of
        [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }].entries()
      ) {
        const { x, y, z }: IAutoMovieVector3 = rotateVector(back, axis);
        const turned: IAutoMovieVector3 = rotateVector(rotation, { x: round * x, y: along * y, z: round * z });
        bend[column] = turned.x;
        bend[3 + column] = turned.y;
        bend[6 + column] = turned.z;
      }
      return bend;
    },
  };

  /** The turn for each metre square to the solid's own +Y and along it. */
  function bends(
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
  ): readonly [round: number, along: number] {
    if (solid.kind === "sphere") return [1 / solid.radius, 1 / solid.radius];
    if (solid.kind === "capsule")
      return [1 / solid.radius, Math.abs(point.y) > solid.halfLength ? 1 / solid.radius : 0];
    // The ends of a cylinder are flat and square to its side.
    if (solid.kind === "cylinder" && Math.abs(normal.y) < 1 / 2)
      return [1 / solid.radius, 0];
    return [0, 0];
  }
}
