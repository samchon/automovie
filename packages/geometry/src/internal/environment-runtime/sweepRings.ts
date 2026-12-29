import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { cross, dot, normalize, subtract } from "../vectors/vector3";

const EPS: number = 1e-12;

/** Carry the section along the path with the same basis at each shared station. */
export function sweepRings(
  path: readonly IAutoMovieVector3[],
  section: readonly IAutoMovieVector2[],
): IAutoMovieVector3[][] {
  const rings: IAutoMovieVector3[][] = [];
  let prevTangent: IAutoMovieVector3 = normalize(subtract(path[1]!, path[0]!));
  const seedUp: IAutoMovieVector3 =
    Math.abs(prevTangent.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  let right: IAutoMovieVector3 = normalize(cross(prevTangent, seedUp));
  let up: IAutoMovieVector3 = normalize(cross(right, prevTangent));

  for (let i = 0; i < path.length; ++i) {
    const origin: IAutoMovieVector3 = path[i]!;
    const tangent: IAutoMovieVector3 =
      i === 0
        ? prevTangent
        : i === path.length - 1
          ? normalize(subtract(path[i]!, path[i - 1]!))
          : normalize(subtract(path[i + 1]!, path[i - 1]!));
    if (i > 0) {
      // Minimum-twist parallel transport of (right, up) from prevTangent to tangent.
      const proj: number = dot(right, tangent);
      const nextRight: IAutoMovieVector3 = {
        x: right.x - proj * tangent.x,
        y: right.y - proj * tangent.y,
        z: right.z - proj * tangent.z,
      };
      const len: number = hypotBinary64(
        hypotBinary64(nextRight.x, nextRight.y),
        nextRight.z,
      );
      if (len > EPS) {
        right = { x: nextRight.x / len, y: nextRight.y / len, z: nextRight.z / len };
        up = normalize(cross(right, tangent));
      }
      prevTangent = tangent;
    }
    rings.push(
      section.map((pt) => ({
        x: origin.x + right.x * pt.x + up.x * pt.y,
        y: origin.y + right.y * pt.x + up.y * pt.y,
        z: origin.z + right.z * pt.x + up.z * pt.y,
      })),
    );
  }
  return rings;
}
