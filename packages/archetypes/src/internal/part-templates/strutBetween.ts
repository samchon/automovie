import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "./IStandingBodies";
import { roundRod } from "./roundRod";

/**
 * A round bar from one point to another.
 *
 * The two points may not coincide, and the second may not lie straight below the first where
 * either is an expression.
 *
 * @param from Middle of the first end.
 * @param to Middle of the second end.
 * @param radius Metres.
 * @returns Its shape and where it stands; the caller states what it weighs.
 */
export function strutBetween(
  from: IStandingBodies.Point,
  to: IStandingBodies.Point,
  radius: IStandingBodies.Measure,
): Pick<IStandingBodies.ISolid, "shape" | "at" | "turn"> {
  const rise: IStandingBodies.Measure = M.less(to[1], from[1]);
  // A bar has no first end, so one whose ends are known is told from the lower one.
  if (typeof rise === "number" && rise < 0) return strutBetween(to, from, radius);
  const x: IStandingBodies.Measure = M.less(to[0], from[0]);
  const z: IStandingBodies.Measure = M.less(to[2], from[2]);
  const length: IStandingBodies.Measure = M.root(
    M.plus(M.times(x, x), M.times(rise, rise), M.times(z, z)),
  );
  // The shortest turn of `+Y` onto a unit direction `u` is `(u.z, 0, -u.x, 1 + u.y)`, made
  // unit again.
  const upright: IStandingBodies.Measure = M.plus(1, M.over(rise, length));
  const norm: IStandingBodies.Measure = M.root(M.times(2, upright));
  return {
    shape: roundRod(length, radius),
    at: from,
    turn: [
      M.over(M.over(z, length), norm),
      0,
      M.times(-1, M.over(M.over(x, length), norm)),
      M.over(upright, norm),
    ],
  };
}
