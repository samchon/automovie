import type { IStandingBodies } from "./IStandingBodies";

/** A straight round bar with both ends given in the enclosing body's frame, in metres. */
export function strutBetween(
  from: IStandingBodies.Point,
  to: IStandingBodies.Point,
  radius: IStandingBodies.Measure,
): Pick<IStandingBodies.ISolid, "shape"> {
  const anchor = ([x, y, z]: IStandingBodies.Point) => ({ part: null, offset: { x, y, z } });
  return { shape: { type: "strut", from: anchor(from), to: anchor(to), radius } };
}
