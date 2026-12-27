import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICameraLinks } from "./ICameraLinks";

/** Which sides of a cell are met, by the count of its points: a piece of a cord as a line, a triangle, and the faces of a tetrahedron. */
const SIDES: Readonly<Record<2 | 3 | 4, readonly (readonly [number, number, number])[]>> = {
  2: [[0, 1, 1]],
  3: [[0, 1, 2]],
  4: [
    [0, 1, 2],
    [0, 1, 3],
    [0, 2, 3],
    [1, 2, 3],
  ],
};

/** All points of a cell. Most cells lie far from the way, and their box says so at once. */
const WHOLE: Readonly<Record<2 | 3 | 4, readonly number[]>> = {
  2: [0, 1],
  3: [0, 1, 2],
  4: [0, 1, 2, 3],
};

/**
 * List the loose parts that a ball can meet on a straight way at one instant, with their
 * distances from it.
 *
 * Each part is met where its points are in the sample, joined as they are after every cut,
 * and as thick as its rig states. Only the cells beside the way are kept, so a part far
 * from it costs one look at each cell.
 *
 * @param ball Radius of the ball, metres.
 * @returns Each part by its id with a reader of the distance between the ball at a place and the part, metres.
 */
export function prepareLooseObstacles(
  { loose }: Pick<ICameraLinks, "loose">,
  { bodies }: Pick<IAutoMovieStagedSample, "bodies">,
  { from, to, ball }: { readonly from: IAutoMovieVector3; readonly to: IAutoMovieVector3; readonly ball: number },
): readonly { readonly id: string; readonly of: number; readonly distance: (
  at: IAutoMovieVector3,
) => number
}[] {
  const starts: readonly number[] = [from.x, from.y, from.z];
  const ends: readonly number[] = [to.x, to.y, to.z];
  const weights: Float64Array = new Float64Array(3);
  return loose.flatMap(({ id, of, part, radius, corners, cells: own }) => {
    const body: IAutoMovieStagedSampleBody = bodies[of]!;
    const points: Float32Array | undefined = body.type === "present" ? body.loose[part] : undefined;
    if (body.type === "absent" || !points) return [];
    const reach: number = ball + radius;
    const cells: Uint32Array = body.cells[part] ?? own;
    const near: number[] = [];
    /** Whether the box about some corners of a cell stands beside the box about the way. */
    function beside(cell: number, asked: readonly number[]): boolean {
      for (let axis: number = 0; axis < 3; ++axis) {
        let least: number = Infinity;
        let most: number = -Infinity;
        for (let i: number = 0; i < asked.length; ++i) {
          const place: number = points![3 * cells[cell + asked[i]!]! + axis]!;
          if (place < least) least = place;
          if (place > most) most = place;
        }
        const [start, end]: readonly [number, number] = [starts[axis]!, ends[axis]!];
        if (
          least - reach > Math.max(start, end) || most + reach < Math.min(start, end)
        )
          return false;
      }
      return true;
    }
    for (let cell: number = 0; cell < cells.length; cell += corners)
      if (beside(cell, WHOLE[corners]))
        for (const side of SIDES[corners])
          if (corners < 4 || beside(cell, side))
            for (const corner of side) near.push(3 * cells[cell + corner]!);
    if (!near.length) return [];
    return [{
      id,
      of,
      distance: ({ x, y, z }: IAutoMovieVector3): number => {
        let least: number = Infinity;
        for (let i: number = 0; i < near.length; i += 3) {
          const a: number = near[i]!;
          const b: number = near[i + 1]!;
          const c: number = near[i + 2]!;
          least = Math.min(least, AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
            x, y, z,
            points[a]!, points[a + 1]!, points[a + 2]!,
            points[b]!, points[b + 1]!, points[b + 2]!,
            points[c]!, points[c + 1]!, points[c + 2]!,
            weights,
          ));
        }
        return Math.sqrt(least) - reach;
      },
    }];
  });
}
