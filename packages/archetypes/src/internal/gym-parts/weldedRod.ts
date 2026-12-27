import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { strutBetween } from "../part-templates/strutBetween";

/**
 * One round rod of a frame that is welded or bent from rods of one matter.
 *
 * Its share of the frame's weight goes by its length and by its thickness twice.
 *
 * @param from Middle of the first end.
 * @param to Middle of the second end.
 * @param radius Metres.
 */
export function weldedRod(
  from: IStandingBodies.Point,
  to: IStandingBodies.Point,
  radius: IStandingBodies.Measure,
  material: string,
): IStandingBodies.IShared {
  const [x, y, z] = ([0, 1, 2] as const).map((axis) => {
    const apart: IStandingBodies.Measure = M.less(to[axis], from[axis]);
    return M.times(apart, apart);
  });
  return {
    ...strutBetween(from, to, radius),
    material,
    share: M.times(M.root(M.plus(x!, y!, z!)), M.times(radius, radius)),
  };
}
