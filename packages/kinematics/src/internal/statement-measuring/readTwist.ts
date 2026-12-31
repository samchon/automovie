import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { IMeasuringScene } from "./IMeasuringScene";

/**
 * Read how one link, or one common mass, moves by the rates of everything that is no unknown.
 *
 * Every frame on a link projects the same derivative rows onto the same rates, so one sweep
 * keeps the sums by the rows of the link. They are summed again for another pose of the body,
 * which holds its rates, and for other unknowns.
 *
 * @param twists Sums that the sweep of these rows keeps, when it keeps any.
 * @param moves Rows of the link with a column for each freedom of its body.
 * @param rows 6 for a link, its shifts then its turns in degrees, or 3 for a mass.
 * @param pose A pose of the body that has a velocity and rates.
 * @param own Unknowns of the body, whose freedoms are left out.
 * @returns One sum for each row, the turns in radians. It belongs to the reader.
 */
export function readTwist(
  twists: IMeasuringScene["twists"],
  moves: Float64Array,
  rows: number,
  pose: IAutoMovieResolvedPose.IBody,
  own: IMeasuringScene.IColumns | undefined,
): Readonly<Float64Array> {
  const known: IMeasuringScene.ITwist | undefined = twists?.get(moves);
  if (known !== undefined && known.pose === pose && known.freedoms === own?.freedoms)
    return known.twist;

  const stride: number = moves.length / rows;
  const twist: Float64Array = new Float64Array(rows);
  const add = (freedom: number, rate: number): void => {
    if (rate === 0 || isFree(freedom)) return;
    for (let row: number = 0; row < rows; ++row)
      twist[row] = twist[row]! +
        moves[stride * row + freedom]! * rate * (row < 3 ? 1 : RADIAN);
  };
  const isFree = (freedom: number): boolean => {
    if (own === undefined) return false;
    if (own.freeMask !== undefined) return own.freeMask[freedom] === 1;
    return own.freedoms.includes(freedom);
  };
  const { linear, angular } = pose.velocity!;
  add(0, linear.x);
  add(1, linear.y);
  add(2, linear.z);
  add(3, angular.x);
  add(4, angular.y);
  add(5, angular.z);
  const rates = pose.rates!;
  for (let index: number = 0; index < rates.length; ++index)
    add(6 + index, rates[index]!);
  twists?.set(moves, { pose, freedoms: own?.freedoms, twist });
  return twist;
}

const RADIAN: number = Math.PI / 180;
