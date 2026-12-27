import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/**
 * A turn of the model's axes, told in the axes of a bone of the median plane at rest.
 *
 * @param lean Degrees of the bone from straight up toward the front.
 */
export function turnAgainst(
  lean: IStandingBodies.Measure,
  [x, y, z, w]: IStandingBodies.Turn,
): IStandingBodies.Turn {
  const half: IStandingBodies.Measure = M.times(0.5, lean);
  const [sine, cosine] = [M.sine(half), M.cosine(half)];
  return [
    M.less(M.times(cosine, x), M.times(sine, w)),
    M.plus(M.times(cosine, y), M.times(sine, z)),
    M.less(M.times(cosine, z), M.times(sine, y)),
    M.plus(M.times(cosine, w), M.times(sine, x)),
  ];
}
