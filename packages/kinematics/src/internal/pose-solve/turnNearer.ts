import { AutoMovieGeometryScalarArithmeticOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import type { IPoseProblem } from "./IPoseProblem";
import { mirrorMiddleSum } from "./mirrorMiddleSum";

/**
 * Give each joint of three turns the one of its two equal answers that lies nearer to where the
 * solve counts from. A pose of which none changes comes back as it is.
 *
 * Every attitude of such a joint has two answers, `(a, b, c)` and `(a + 180, d - b, c + 180)`, and
 * steps may end at either. Neighbours in time that ended in different ones stand alike, but the
 * way between them turns the link around. Nothing is solved for it.
 */
export function turnNearer(
  { bodies, freedoms, props: { near } }: Pick<IPoseProblem, "bodies" | "freedoms" | "props">,
  pose: IAutoMovieResolvedPose,
): IAutoMovieResolvedPose {
  let isTurned: boolean = false;
  const turned: IAutoMovieResolvedPose = {
    bodies: pose.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const own: IPoseProblem.IBody | undefined = bodies.find(({ body }) => body === one.body);
      if (own === undefined) return one;
      const from: Float64Array = near.bodies.find(({ body }) => body === one.body)!.values;
      let values: Float64Array | undefined;
      for (const { first, unknowns, middleSum } of own.mirrors ?? listMirrors(own)) {
        const other: readonly number[] | null = mirrorAnswer(
          own.rig,
          first,
          middleSum,
          one.values,
          from,
        );
        if (other === null) continue;
        if (own.travel && other.some((value, index) => {
          const bound = own.travel!.get(first + index);
          return bound !== undefined && (value < bound.least || value > bound.most);
        })) continue;
        const cost = (at: (index: number) => number): number => unknowns.reduce((
          sum,
          unknown,
          index,
        ) => {
          const away: number = at(index) - from[first + index]!;
          return sum + freedoms[unknown]!.cost * away * away;
        }, 0);
        if (
          cost((index) => other[index]!) >= cost((index) => one.values[first + index]!)
        )
          continue;
        values ??= one.values.slice();
        values.set(other, first);
        isTurned = true;
      }
      return values === undefined ? one : { ...one, values };
    }),
  };
  return isTurned ? turned : pose;
}

/** Find the joints with two answers for a problem that was stated without them. */
function listMirrors(
  { rig, columns }: Pick<IPoseProblem.IBody, "rig" | "columns">,
): readonly IPoseProblem.IMirror[] {
  return rig.links.flatMap((link): readonly IPoseProblem.IMirror[] => {
    if (link.count !== 3) return [];
    const { first } = link;
    const unknowns: IPoseProblem.IMirror["unknowns"] = [columns[first]!, columns[first + 1]!, columns[first + 2]!];
    if (unknowns.some((unknown) => unknown < 0)) return [];
    const middleSum: number | null = mirrorMiddleSum(rig, link);
    return middleSum === null ? [] : [{ first, unknowns, middleSum }];
  });
}

/** The other values of a joint with the same attitude, or `null` where one lies beyond its range. */
function mirrorAnswer(
  rig: IAutoMovieResolvedRig,
  first: number,
  middleSum: number,
  values: Float64Array,
  from: Float64Array,
): readonly number[] | null {
  const v0: number = AutoMovieGeometryScalarArithmeticOperations.nearestCycle(
    values[first]! + 180,
    from[first]!,
    360,
  );
  const c0 = rig.coordinates[first]!;
  if (v0 < c0.least || v0 > c0.most) return null;
  const v1: number = AutoMovieGeometryScalarArithmeticOperations.nearestCycle(
    middleSum - values[first + 1]!,
    from[first + 1]!,
    360,
  );
  const c1 = rig.coordinates[first + 1]!;
  if (v1 < c1.least || v1 > c1.most) return null;
  const v2: number = AutoMovieGeometryScalarArithmeticOperations.nearestCycle(
    values[first + 2]! + 180,
    from[first + 2]!,
    360,
  );
  const c2 = rig.coordinates[first + 2]!;
  if (v2 < c2.least || v2 > c2.most) return null;
  return [v0, v1, v2];
}
