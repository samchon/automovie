import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

/**
 * The solid with the corners of a hull where they stand in the model, so that the origin which
 * a declaration chose for its shape is no difference. The faces follow from the corners.
 */
export function standSolid(solid: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape {
  if (solid.kind !== "hull") return solid;
  const { position, rotation } = solid.transform;
  return {
    kind: "hull",
    id: solid.id,
    material: solid.material,
    points: solid.points.map((point) => {
      const { x, y, z } = AutoMovieGeometryQuaternion.rotateVector(rotation, point);
      return { x: position.x + x, y: position.y + y, z: position.z + z };
    }),
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}
