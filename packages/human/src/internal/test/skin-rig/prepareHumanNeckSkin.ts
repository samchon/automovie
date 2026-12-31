import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSurface } from "../../profile-loft/IHumanSurface";

/**
 * Rotate the joined neck into the drawing frame. Forward, up, right to
 * left, up, forward has determinant +1, so face order stays unchanged.
 * Positions become millimetres. Normals keep unit scale.
 */
export function prepareHumanNeckSkin(surface: Pick<IHumanSurface, "positions" | "normals" | "indices">) {
  const turn = (source: Float64Array, scale: number): Float64Array =>
    Float64Array.from(source, (_, i) => scale * (i % 3 === 0 ? -source[i + 2]! : i % 3 === 1 ? source[i]! : source[i - 2]!));
  const positions = turn(surface.positions, 1000);
  const normals = turn(surface.normals, 1);
  const indices = surface.indices;
  const read = (from: Float64Array, id: number): AutoMovieVector3Tuple => [from[3 * id]!, from[3 * id + 1]!, from[3 * id + 2]!];
  const face = (index: number) => {
    const ids = [indices[3 * index]!, indices[3 * index + 1]!, indices[3 * index + 2]!];
    const points = ids.map((id) => read(positions, id));
    const [a, b, c] = points;
    const outward = AutoMovieGeometrySolidVector.combine(ids.map((id) => [1, read(normals, id)]));
    const sign = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(b!, a!), AutoMovieGeometrySolidVector.sub(c!, a!)), outward);
    return { ids, points, sign };
  };
  return { positions, normals, indices, face };
}
