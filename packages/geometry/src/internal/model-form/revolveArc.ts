import type {
  AutoMovieVector2Tuple,
  IAutoMovieMesh,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { ITurnedPoint } from "../form-geometry/ITurnedPoint";
import { formDirections } from "../form-geometry/formDirections";
import { meshOf } from "../mesh-building/meshOf";
import { triangulatePlanarGraph } from "../planar-triangulation/triangulatePlanarGraph";
import { FormFailure } from "./FormFailure";

/**
 * The part of a turned solid between two half planes through its axis, with its two ends
 * closed in them.
 *
 * @param profile A closed meridian, up its outside and down its inside or along the axis,
 *   without its first point again at the end.
 * @param arc Degrees from +X toward +Z.
 */
export function revolveArc(
  profile: readonly ITurnedPoint[],
  arc: { readonly from: number; readonly to: number; readonly segments: number },
): IAutoMovieMesh {
  const directions = formDirections(arc, "vertex");
  if (!directions.success)
    throw new FormFailure("model.drawing", directions.errors);
  const count: number = profile.length;
  const positions: number[] = [];
  const indices: number[] = [];
  for (const { x, y: z } of directions.value)
    for (const point of profile)
      positions.push(point.x * x, point.y, (point.z ?? point.x) * z);
  const area: number = profile.reduce((sum, { x, y }, i) => {
    const next: IAutoMovieVector2 = profile[(i + 1) % count]!;
    return sum + x * next.y - next.x * y;
  }, 0);
  if (area <= 0)
    throw new RangeError("A meridian must run up its outside and down its inside.");
  for (let k: number = 0; k + 1 < directions.value.length; ++k)
    for (let i: number = 0; i < count; ++i) {
      const j: number = (i + 1) % count;
      const [a, b] = [k * count + i, k * count + j];
      // A point on the axis stays where it is, so its side of the strip has no width.
      if (profile[j]!.x > 0) indices.push(a, b, b + count);
      if (profile[i]!.x > 0) indices.push(a, b + count, a + count);
    }
  const cut = triangulatePlanarGraph(
    profile.map(({ x, y }): AutoMovieVector2Tuple => [x, y]),
    profile.map((_, i): [number, number] => [i, (i + 1) % count]),
  );
  if (cut.crossing) throw new RangeError("A meridian crosses itself.");
  for (const last of [false, true]) {
    const base: number = positions.length / 3;
    const { x, y: z } = directions.value.at(last ? -1 : 0)!;
    for (const point of profile)
      positions.push(point.x * x, point.y, (point.z ?? point.x) * z);
    for (const [a, b, c] of cut.triangles)
      if (last) indices.push(base + a, base + b, base + c);
      else indices.push(base + a, base + c, base + b);
  }
  return meshOf(positions, indices);
}
