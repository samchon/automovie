import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

// glTF f6925ecaa292 Specification.adoc:3411–3460. Rotation keys use the short arc.
export function linearTuple(
  property: string, a: ArrayLike<number>, b: ArrayLike<number>, t: number,
): number[] {
  if (property === "rotation") {
    function read(tuple: ArrayLike<number>): IAutoMovieQuaternion {
      return AutoMovieGeometryQuaternion.normalize({ x: tuple[0]!, y: tuple[1]!, z: tuple[2]!, w: tuple[3]! });
    }
    const q: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareSlerp(read(a), read(b))(t);
    return [q.x, q.y, q.z, q.w];
  }
  return Array.from(a, (value: number, i: number): number => value * (1 - t) + b[i]! * t);
}
