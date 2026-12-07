import type {
  IAutoMovieBuiltSpace,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBuiltSpaceSliceSegment } from "./IBuiltSpaceSliceSegment";

/**
 * The section of every shell triangle at a height.
 */
export function shellSection(
  space: IAutoMovieBuiltSpace,
  height: number,
): IBuiltSpaceSliceSegment[] {
  const shell: NonNullable<IAutoMovieBuiltSpace["shell"]> = space.shell!;
  const segments: IBuiltSpaceSliceSegment[] = [];
  for (let face: number = 0; face + 2 < shell.triangles.length; face += 3) {
    const corners: (IAutoMovieVector3 | undefined)[] = [0, 1, 2].map(
      (corner: number): IAutoMovieVector3 | undefined =>
        shell.vertices[shell.triangles[face + corner]!],
    );
    // A triple naming a missing vertex is dropped, as builtSpaceContainsPoint
    // drops it before its winding query.
    if (
      corners.some(
        (corner: IAutoMovieVector3 | undefined): boolean =>
          corner === undefined,
      )
    )
      continue;
    const points: IAutoMovieVector3[] = [];
    for (let index: number = 0; index < 3; ++index) {
      const p: IAutoMovieVector3 = corners[index]!;
      const q: IAutoMovieVector3 = corners[(index + 1) % 3]!;
      const dp: number = p.y - height;
      const dq: number = q.y - height;
      if (dp === 0) points.push({ x: p.x, y: height, z: p.z });
      else if (dp * dq < 0) {
        const t: number = dp / (dp - dq);
        points.push({
          x: p.x + t * (q.x - p.x),
          y: height,
          z: p.z + t * (q.z - p.z),
        });
      }
    }
    // Three points on the cut are a triangle lying in it, which bounds
    // nothing across the cut.
    if (points.length === 1 || points.length === 2)
      segments.push({ from: points[0]!, to: points[points.length - 1]! });
  }
  return segments;
}
