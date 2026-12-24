import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelPhase } from "./ILevelPhase";

/**
 * Tell the angular momentum about the common centre after masses join and pushes act.
 *
 * It is the sum of what each part had about its own centre and of the moment of its
 * momentum about the new one. A push adds its moment.
 *
 * @param turning Before, about the centre of what was there.
 * @param before Place and velocity of what was there.
 * @param centre The new common centre.
 */
export function joinMassTurning(
  { turn, set }: Pick<ILevelGroup, "turn" | "set">,
  { source, joins }: Pick<ILevelPhase, "source" | "joins">,
  turning: Vector,
  before: { readonly centre: Vector; readonly velocity: Vector },
  centre: Vector,
): Vector {
  const own: number = source.mass -
    joins.reduce((sum, { mass }) => sum + mass, 0);
  let sum: Vector = V.add(
    turning,
    V.cross(V.subtract(before.centre, centre), V.scale(before.velocity, own)),
  );
  for (const join of joins)
    sum =
      V.add(V.add(sum, join.turning), V.cross(V.subtract(join.centre, centre), V.scale(join.velocity, join.mass)));
  for (const { impulse, at } of source.pushes ?? [])
    sum =
      V.add(sum, V.cross(V.subtract(set.enter(at), centre), turn.enter(impulse)));
  return sum;
}
